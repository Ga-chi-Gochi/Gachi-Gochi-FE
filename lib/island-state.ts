import AsyncStorage from '@react-native-async-storage/async-storage';

import { legacyCells } from '@/constants/island-cells';
import { toIslandStage } from '@/constants/island-stages';
import { getIslandStage, type IslandZoneId } from '@/constants/island-zones';
import { cleanEquipped, type EquippedWear } from '@/constants/wear-slots';

const ISLAND_STATE_KEY = 'island/state';

export type PlacedDecor = {
  itemId: string;
  x: number;
  y: number;
};

export type IslandStateRecord = {
  coins: number;
  owned: string[];
  placed: PlacedDecor[];
  unlockedZones: IslandZoneId[];
  /** 화산/확장 연출을 이미 본 구역 */
  seenZoneUnlocks: IslandZoneId[];
  /**
   * XP는 찼지만 홈에서 확장 연출을 아직 안 본 구역.
   * 닫아도 홈에 오면 자동으로 재생한다.
   */
  pendingExpandZoneId: IslandZoneId | null;
  equipped: EquippedWear;
};

const DEFAULT_RECORD: IslandStateRecord = {
  coins: 120,
  owned: [],
  placed: [],
  unlockedZones: ['core'],
  seenZoneUnlocks: ['core'],
  pendingExpandZoneId: null,
  equipped: {},
};

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

const ZONE_IDS: IslandZoneId[] = ['core', 'east', 'west', 'north', 'south'];

function asZoneId(value: unknown): IslandZoneId | null {
  return typeof value === 'string' && (ZONE_IDS as string[]).includes(value) ? (value as IslandZoneId) : null;
}

function normalizePlaced(raw: unknown, unlocked: IslandZoneId[]): PlacedDecor[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const cells: PlacedDecor[] = [];
  const legacy: { itemId: string; zoneId: IslandZoneId }[] = [];
  for (const entry of raw as Record<string, unknown>[]) {
    if (!entry || typeof entry.itemId !== 'string') {
      continue;
    }
    const itemId = entry.itemId;
    if (cells.some((cell) => cell.itemId === itemId) || legacy.some((old) => old.itemId === itemId)) {
      continue;
    }
    if (Number.isInteger(entry.x) && Number.isInteger(entry.y)) {
      cells.push({ itemId, x: entry.x as number, y: entry.y as number });
      continue;
    }
    const zoneId = asZoneId(entry.zoneId);
    if (zoneId) {
      legacy.push({ itemId, zoneId });
    }
  }
  if (legacy.length === 0) {
    return cells;
  }
  return [...cells, ...legacyCells(toIslandStage(getIslandStage(unlocked)), legacy, cells)];
}

function normalize(saved: Partial<IslandStateRecord> | null | undefined): IslandStateRecord {
  const unlockedRaw = Array.isArray(saved?.unlockedZones) ? saved.unlockedZones : ['core'];
  const unlocked = unlockedRaw.map(asZoneId).filter((id): id is IslandZoneId => id != null);
  const seenRaw = Array.isArray(saved?.seenZoneUnlocks) ? saved.seenZoneUnlocks : ['core'];
  const seen = seenRaw.map(asZoneId).filter((id): id is IslandZoneId => id != null);
  const pendingExpandZoneId = asZoneId(saved?.pendingExpandZoneId);
  const owned = Array.isArray(saved?.owned) ? saved.owned.filter((id): id is string => typeof id === 'string') : [];
  const unlockedZones = unlocked.includes('core') ? unlocked : (['core', ...unlocked] as IslandZoneId[]);
  return {
    coins: Math.max(0, Number(saved?.coins) || DEFAULT_RECORD.coins),
    owned,
    placed: normalizePlaced(saved?.placed, unlockedZones),
    unlockedZones,
    seenZoneUnlocks: seen.includes('core') ? seen : (['core', ...seen] as IslandZoneId[]),
    pendingExpandZoneId,
    equipped: cleanEquipped(saved?.equipped, owned),
  };
}

async function readUnlocked(): Promise<IslandStateRecord> {
  const raw = await AsyncStorage.getItem(ISLAND_STATE_KEY);
  if (!raw) {
    return { ...DEFAULT_RECORD, owned: [], placed: [], unlockedZones: ['core'], seenZoneUnlocks: ['core'], equipped: {} };
  }
  try {
    return normalize(JSON.parse(raw) as Partial<IslandStateRecord>);
  } catch {
    return { ...DEFAULT_RECORD, owned: [], placed: [], unlockedZones: ['core'], seenZoneUnlocks: ['core'], equipped: {} };
  }
}

async function writeUnlocked(next: IslandStateRecord): Promise<IslandStateRecord> {
  const record = normalize(next);
  await AsyncStorage.setItem(ISLAND_STATE_KEY, JSON.stringify(record));
  return record;
}

export function readIslandState(): Promise<IslandStateRecord> {
  return enqueue(readUnlocked);
}

export function writeIslandState(next: IslandStateRecord): Promise<IslandStateRecord> {
  return enqueue(() => writeUnlocked(next));
}

export function updateIslandState(patch: (current: IslandStateRecord) => IslandStateRecord): Promise<IslandStateRecord> {
  return enqueue(async () => {
    const current = await readUnlocked();
    return writeUnlocked(patch(current));
  });
}

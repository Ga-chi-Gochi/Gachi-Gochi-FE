/** Sprout Lands 풍 섬 단계. 기디 에셋 오면 레이아웃만 유지하고 스프라이트 교체. */
import { ISLAND_LAST_STAGE } from '@/constants/island-stages';

export type IslandZoneId = 'core' | 'east' | 'west' | 'north' | 'south';

/** stage3 섬 아트 크기 (game island-stages stage3 과 동일) */
export const ISLAND_STAGE3_ART = {
  width: 480,
  height: 512,
  cols: 15,
  rows: 16,
} as const;

/**
 * stage3 북서 풀숲 — gachi-island forest.png (192×128).
 * Phaser 정적 숲·탐험 애니·RN 터치·튜토리얼이 같은 박스를 쓴다.
 * (west 구역과 별개 — 배치 구역 west 는 서쪽 육지, 탐험은 이 숲 박스)
 */
// 숲 = 디자이너 숲(192×128)의 0.85배(163×109, 2026-11-26 결정). 원래 자리의 왼쪽·바닥(y 164)에 맞춰 놓는다
export const ISLAND_FOREST_ART = { x: 28, y: 55, w: 163, h: 109 } as const;

export const ISLAND_FOREST_SHARE = {
  x: ISLAND_FOREST_ART.x / ISLAND_STAGE3_ART.width,
  y: ISLAND_FOREST_ART.y / ISLAND_STAGE3_ART.height,
  w: ISLAND_FOREST_ART.w / ISLAND_STAGE3_ART.width,
  h: ISLAND_FOREST_ART.h / ISLAND_STAGE3_ART.height,
} as const;

/**
 * 섬 아트 기준 구역 비율 (game zoneFrame 과 동일).
 * west = 서쪽 육지(배치용). 탐험 터치·가이드는 ISLAND_FOREST_ART 를 쓴다.
 */
export const ISLAND_ZONE_SHARE: Record<IslandZoneId, { x: number; y: number; w: number; h: number }> = {
  core: { x: 0.25, y: 0.55, w: 0.5, h: 0.25 },
  east: { x: 0.62, y: 0.25, w: 0.28, h: 0.3 },
  west: { x: 0.08, y: 0.35, w: 0.28, h: 0.25 },
  north: { x: 0.4, y: 0.06, w: 0.4, h: 0.16 },
  south: { x: 0.3, y: 0.8, w: 0.4, h: 0.1 },
};

export type IslandZone = {
  id: IslandZoneId;
  name: string;
  detail: string;
  /** 섬 단계 (1~5). core=1 */
  stage: number;
  /** 이 구역을 열려면 필요한 누적 XP (MVP 임시: 18 / 36 / 60 / 90) */
  unlockXp: number;
  /** 맵 위 상대 위치 (0~1). 값이 가까울수록 땅이 겹쳐 하나로 보임 */
  anchor: { x: number; y: number };
  /** 땅 덩어리 크기 배율 */
  size: number;
  volcanoBurst?: boolean;
};

export const ISLAND_ZONES: IslandZone[] = [
  {
    id: 'core',
    name: '중앙 섬',
    detail: '가치고치가 사는 기본 섬',
    stage: 1,
    unlockXp: 0,
    anchor: { x: 0.5, y: 0.54 },
    size: 1,
  },
  {
    id: 'east',
    name: '동쪽 해안',
    detail: '화산이 식으며 이어진 새 땅',
    stage: 2,
    unlockXp: 18,
    anchor: { x: 0.68, y: 0.54 },
    size: 0.78,
    volcanoBurst: true,
  },
  {
    id: 'west',
    name: '서쪽 숲',
    detail: '나무를 심기 좋은 구역',
    stage: 3,
    unlockXp: 36,
    anchor: { x: 0.32, y: 0.52 },
    size: 0.74,
  },
  {
    id: 'north',
    name: '북쪽 화산',
    detail: '화산 기슭이 섬에 붙었어요',
    stage: 4,
    unlockXp: 60,
    anchor: { x: 0.5, y: 0.34 },
    size: 0.82,
    volcanoBurst: true,
  },
  {
    id: 'south',
    name: '남쪽 들판',
    detail: '가장 넓은 들판이 열렸어요',
    stage: 5,
    unlockXp: 90,
    anchor: { x: 0.5, y: 0.72 },
    size: 0.8,
  },
];

export const ISLAND_STAGE_MAX: number = ISLAND_LAST_STAGE;

export function getZone(id: IslandZoneId): IslandZone | undefined {
  return ISLAND_ZONES.find((zone) => zone.id === id);
}

export function getIslandStage(unlocked: IslandZoneId[]): number {
  const stages = unlocked
    .map((id) => getZone(id)?.stage ?? 1)
    .filter((stage) => stage > 0);
  return stages.length === 0 ? 1 : Math.min(ISLAND_STAGE_MAX, Math.max(...stages));
}

export function getNextExpandZone(unlocked: IslandZoneId[]): IslandZone | null {
  const stage = getIslandStage(unlocked);
  if (stage >= ISLAND_STAGE_MAX) {
    return null;
  }
  return ISLAND_ZONES.find((zone) => zone.stage === stage + 1) ?? null;
}

/** XP만으로 다음 구역을 열 수 있는지 */
export function canExpandIsland(unlocked: IslandZoneId[], xp: number): boolean {
  const next = getNextExpandZone(unlocked);
  if (!next) {
    return false;
  }
  return xp >= next.unlockXp;
}

export function getUnlockableZones(xp: number, unlocked: IslandZoneId[]): IslandZone[] {
  return ISLAND_ZONES.filter((zone) => xp >= zone.unlockXp && !unlocked.includes(zone.id));
}

/** 다음 섬 확장까지의 XP 진행 비율 (0~1). 더 열 구역이 없으면 1 */
export function getIslandXpRatio(unlocked: IslandZoneId[], xp: number): number {
  const next = getNextExpandZone(unlocked);
  if (!next) {
    return 1;
  }
  const prevXp = ISLAND_ZONES.find((zone) => zone.stage === next.stage - 1)?.unlockXp ?? 0;
  const span = next.unlockXp - prevXp;
  if (span <= 0) {
    return xp >= next.unlockXp ? 1 : 0;
  }
  return Math.min(1, Math.max(0, (Math.max(0, xp) - prevXp) / span));
}

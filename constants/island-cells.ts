import { isLandCell, ISLAND_LAST_STAGE, ISLAND_STAGE_ART, type IslandStageId } from '@/constants/island-stages';
import { ISLAND_FOREST_ART, ISLAND_ZONE_SHARE, type IslandZoneId } from '@/constants/island-zones';

export const ISLAND_CELL = 32;

export const ISLAND_VOLCANO_FRAME = { width: 96, height: 128 } as const;

export const ISLAND_VOLCANO_FOOT = { width: 96, height: 64 } as const;

const LAND_INSET = 2;
const LEGACY_SPOT = { x: 0.35, y: 0.45 } as const;

export type IslandBox = { left: number; top: number; width: number; height: number };

export type IslandCell = { x: number; y: number };

export type PlacedCell = { itemId: string; x: number; y: number };

export type CellBlock = 'sea' | 'volcano' | 'forest' | 'decor' | null;

export function islandZoneBox(stage: IslandStageId, zoneId: IslandZoneId): IslandBox {
  const art = ISLAND_STAGE_ART[stage];
  const share = ISLAND_ZONE_SHARE[zoneId];
  return {
    left: share.x * art.width,
    top: share.y * art.height,
    width: share.w * art.width,
    height: share.h * art.height,
  };
}

export function islandStageShift(stage: IslandStageId) {
  const [lx, ly] = ISLAND_STAGE_ART[ISLAND_LAST_STAGE].volcanoAnchor;
  const [sx, sy] = ISLAND_STAGE_ART[stage].volcanoAnchor;
  return { x: lx - sx, y: ly - sy };
}

export function islandVolcanoSprite(stage: IslandStageId): IslandBox {
  const [ax, ay] = ISLAND_STAGE_ART[stage].volcanoAnchor;
  return {
    left: ax - ISLAND_VOLCANO_FRAME.width / 2,
    top: ay - ISLAND_VOLCANO_FRAME.height,
    width: ISLAND_VOLCANO_FRAME.width,
    height: ISLAND_VOLCANO_FRAME.height,
  };
}

export function islandForestBox(stage: IslandStageId): IslandBox | null {
  if (stage !== ISLAND_LAST_STAGE) {
    return null;
  }
  return { left: ISLAND_FOREST_ART.x, top: ISLAND_FOREST_ART.y, width: ISLAND_FOREST_ART.w, height: ISLAND_FOREST_ART.h };
}

function volcanoFootLast(): IslandBox {
  const [ax, ay] = ISLAND_STAGE_ART[ISLAND_LAST_STAGE].volcanoAnchor;
  return {
    left: ax - ISLAND_VOLCANO_FOOT.width / 2,
    top: ay - ISLAND_VOLCANO_FOOT.height,
    width: ISLAND_VOLCANO_FOOT.width,
    height: ISLAND_VOLCANO_FOOT.height,
  };
}

function forestLast(): IslandBox {
  return { left: ISLAND_FOREST_ART.x, top: ISLAND_FOREST_ART.y, width: ISLAND_FOREST_ART.w, height: ISLAND_FOREST_ART.h };
}

function overlaps(a: IslandBox, b: IslandBox) {
  return a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
}

export function cellBox(stage: IslandStageId, cell: IslandCell): IslandBox {
  const shift = islandStageShift(stage);
  return { left: cell.x * ISLAND_CELL - shift.x, top: cell.y * ISLAND_CELL - shift.y, width: ISLAND_CELL, height: ISLAND_CELL };
}

export function cellAtPoint(stage: IslandStageId, x: number, y: number): IslandCell {
  const shift = islandStageShift(stage);
  return { x: Math.floor((x + shift.x) / ISLAND_CELL), y: Math.floor((y + shift.y) / ISLAND_CELL) };
}

export function cellRange(stage: IslandStageId) {
  const art = ISLAND_STAGE_ART[stage];
  const shift = islandStageShift(stage);
  return {
    x0: Math.floor(shift.x / ISLAND_CELL),
    y0: Math.floor(shift.y / ISLAND_CELL),
    x1: Math.ceil((shift.x + art.width) / ISLAND_CELL) - 1,
    y1: Math.ceil((shift.y + art.height) / ISLAND_CELL) - 1,
  };
}

function onLand(stage: IslandStageId, box: IslandBox) {
  const art = ISLAND_STAGE_ART[stage];
  const xs = [box.left + LAND_INSET, box.left + box.width - LAND_INSET];
  const ys = [box.top + LAND_INSET, box.top + box.height - LAND_INSET];
  return xs.every((x) => ys.every((y) => isLandCell(art, Math.floor(x / ISLAND_CELL), Math.floor(y / ISLAND_CELL))));
}

export function cellOnLand(stage: IslandStageId, cell: IslandCell) {
  return onLand(stage, cellBox(stage, cell));
}

export function cellTouchesLand(stage: IslandStageId, cell: IslandCell) {
  const box = cellBox(stage, cell);
  const art = ISLAND_STAGE_ART[stage];
  return isLandCell(art, Math.floor((box.left + box.width / 2) / ISLAND_CELL), Math.floor((box.top + box.height / 2) / ISLAND_CELL));
}

export function cellBlock(stage: IslandStageId, cell: IslandCell, placed: PlacedCell[], ignoreItemId?: string | null): CellBlock {
  if (!onLand(stage, cellBox(stage, cell))) {
    return 'sea';
  }
  const last = cellBox(ISLAND_LAST_STAGE, cell);
  if (overlaps(last, volcanoFootLast())) {
    return 'volcano';
  }
  if (overlaps(last, forestLast())) {
    return 'forest';
  }
  if (placed.some((entry) => entry.itemId !== ignoreItemId && entry.x === cell.x && entry.y === cell.y)) {
    return 'decor';
  }
  return null;
}

export function nearestFreeCell(
  stage: IslandStageId,
  point: { x: number; y: number },
  placed: PlacedCell[],
  ignoreItemId?: string | null,
): IslandCell | null {
  const shift = islandStageShift(stage);
  const range = cellRange(stage);
  const target = { x: point.x + shift.x, y: point.y + shift.y };
  let best: IslandCell | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let y = range.y0; y <= range.y1; y += 1) {
    for (let x = range.x0; x <= range.x1; x += 1) {
      if (cellBlock(stage, { x, y }, placed, ignoreItemId)) {
        continue;
      }
      const dist = Math.hypot((x + 0.5) * ISLAND_CELL - target.x, (y + 0.5) * ISLAND_CELL - target.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x, y };
      }
    }
  }
  return best;
}

export function zoneStartCell(
  stage: IslandStageId,
  zoneId: IslandZoneId | undefined,
  placed: PlacedCell[],
  ignoreItemId?: string | null,
): IslandCell | null {
  const art = ISLAND_STAGE_ART[stage];
  const box = zoneId ? islandZoneBox(stage, zoneId) : { left: 0, top: 0, width: art.width, height: art.height };
  return nearestFreeCell(stage, { x: box.left + box.width / 2, y: box.top + box.height / 2 }, placed, ignoreItemId);
}

export function legacyCells(
  stage: IslandStageId,
  entries: { itemId: string; zoneId: IslandZoneId }[],
  taken: PlacedCell[] = [],
): PlacedCell[] {
  const result: PlacedCell[] = [];
  for (const entry of entries) {
    const box = islandZoneBox(stage, entry.zoneId);
    const cell = nearestFreeCell(
      stage,
      { x: box.left + box.width * LEGACY_SPOT.x, y: box.top + box.height * LEGACY_SPOT.y },
      [...taken, ...result],
    );
    if (cell) {
      result.push({ itemId: entry.itemId, ...cell });
    }
  }
  return result;
}

export function islandZoneOfCell(stage: IslandStageId, cell: IslandCell): IslandZoneId {
  const box = cellBox(stage, cell);
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  let best: IslandZoneId = 'core';
  let bestDist = Number.POSITIVE_INFINITY;
  for (const zoneId of Object.keys(ISLAND_ZONE_SHARE) as IslandZoneId[]) {
    const zone = islandZoneBox(stage, zoneId);
    const inside = cx >= zone.left && cx <= zone.left + zone.width && cy >= zone.top && cy <= zone.top + zone.height;
    const dist = inside ? -1 : Math.hypot(zone.left + zone.width / 2 - cx, zone.top + zone.height / 2 - cy);
    if (dist < bestDist) {
      bestDist = dist;
      best = zoneId;
    }
  }
  return best;
}

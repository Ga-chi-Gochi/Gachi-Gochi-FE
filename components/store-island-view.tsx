import { Image } from 'expo-image';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { PixelRatio, Platform, Pressable, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { usePlayState } from '@/components/play-state';
import { ShopItemSprite } from '@/components/store-product-image';
import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { WalkButton } from '@/components/walking/walk-wide-button';
import { getShopItem } from '@/constants/content';
import {
  cellAtPoint,
  cellBlock,
  cellBox,
  cellOnLand,
  cellRange,
  cellTouchesLand,
  islandForestBox,
  islandVolcanoSprite,
  ISLAND_CELL,
  zoneStartCell,
  type CellBlock,
  type IslandBox,
  type IslandCell,
  type PlacedCell,
} from '@/constants/island-cells';
import { ISLAND_STAGE_ART, toIslandStage, type IslandStageId } from '@/constants/island-stages';
import { useResponsive } from '@/hooks/use-responsive';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ISLAND_PADDING = 8;
const ISLAND_KEEP_SHARE = 1 / 3;
const PREVIEW_SKY = '#CFEAF5';
const GRID_LINE = 'rgba(26,21,32,0.16)';
const CELL_OK = 'rgba(120,185,67,0.32)';
const CELL_NO = 'rgba(214,64,22,0.28)';
const GHOST_OK = 'rgba(120,185,67,0.55)';
const GHOST_NO = 'rgba(214,64,22,0.55)';
const GHOST_OPACITY = 0.6;
const RATIO = PixelRatio.get();
const GRID_HAIR = 1 / RATIO;
const STAGE_IMAGES: Record<IslandStageId, readonly number[]> = {
  1: [require('@/assets/island-v3/stage1.png'), require('@/assets/island-v3/hd/stage1-x2.png'), require('@/assets/island-v3/hd/stage1-x3.png')],
  2: [require('@/assets/island-v3/stage2.png'), require('@/assets/island-v3/hd/stage2-x2.png'), require('@/assets/island-v3/hd/stage2-x3.png')],
  3: [require('@/assets/island-v3/stage3.png'), require('@/assets/island-v3/hd/stage3-x2.png'), require('@/assets/island-v3/hd/stage3-x3.png')],
};
const VOLCANO_IMAGES: readonly number[] = [
  require('@/assets/island-v3/volcano-rest.png'),
  require('@/assets/island-v3/hd/volcano-rest-x2.png'),
  require('@/assets/island-v3/hd/volcano-rest-x3.png'),
];
const FOREST_IMAGES: readonly number[] = [
  require('@/assets/island-v3/forest.png'),
  require('@/assets/island-v3/hd/forest-x2.png'),
  require('@/assets/island-v3/hd/forest-x3.png'),
];
const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

function getIslandFit(stage: IslandStageId, width: number, height: number, padding: number) {
  const ratio = PixelRatio.get();
  const art = ISLAND_STAGE_ART[stage];
  const room = Math.min(((width - padding * 2) * ratio) / art.width, ((height - padding * 2) * ratio) / art.height);
  const crisp = room >= 1;
  const pixels = crisp ? Math.floor(room) : Math.max(0.01, room);
  const unit = pixels / ratio;
  const left = Math.round(((width - art.width * unit) / 2) * ratio) / ratio;
  const top = Math.round(((height - art.height * unit) / 2) * ratio) / ratio;
  return { unit, pixels, crisp, left, top, width: art.width * unit, height: art.height * unit };
}

function clampPan(value: number, zoom: number, view: number, island: number) {
  'worklet';
  const scaled = island * zoom;
  const keep = Math.min(view, scaled) * ISLAND_KEEP_SHARE;
  const limit = Math.max(0, view / 2 + scaled / 2 - keep);
  return Math.min(limit, Math.max(-limit, value));
}

function snapZoom(zoom: number, pixels: number, crisp: boolean) {
  'worklet';
  const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
  if (!crisp) {
    return clamped;
  }
  const steps = Math.max(pixels, Math.round(clamped * pixels));
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, steps / pixels));
}

function pickArt(images: readonly number[], devicePerArt: number) {
  return images[devicePerArt <= 1 ? 0 : devicePerArt <= 2 ? 1 : 2];
}

function snapPx(value: number) {
  'worklet';
  return Math.round(value * RATIO) / RATIO;
}

type Layer = { key: string; bottom: number; node: ReactNode };

export type IslandPlacement = {
  ghost: IslandCell | null;
  ghostBlock: CellBlock;
  setGhost: (cell: IslandCell) => void;
  clearGhost: () => void;
  menuItemId: string | null;
  setMenuItemId: (itemId: string | null) => void;
};

export function useIslandPlacement(layout: PlacedCell[], placingItemId: string | null): IslandPlacement {
  const { islandStage } = usePlayState();
  const stage = toIslandStage(islandStage);
  const [ghostState, setGhostState] = useState<{ itemId: string; cell: IslandCell } | null>(null);
  const [menuItemId, setMenuItemId] = useState<string | null>(null);
  const current = placingItemId ? layout.find((entry) => entry.itemId === placingItemId) : undefined;
  const startCell = current
    ? { x: current.x, y: current.y }
    : placingItemId
      ? zoneStartCell(stage, getShopItem(placingItemId)?.preferredZone, layout, placingItemId)
      : null;
  const ghost = placingItemId && ghostState?.itemId === placingItemId ? ghostState.cell : startCell;
  return {
    ghost,
    ghostBlock: ghost && placingItemId ? cellBlock(stage, ghost, layout, placingItemId) : 'sea',
    setGhost: (cell) => {
      if (placingItemId) {
        setGhostState({ itemId: placingItemId, cell });
      }
    },
    clearGhost: () => setGhostState(null),
    menuItemId,
    setMenuItemId,
  };
}

export function StoreIslandView({
  width: initialWidth,
  height: initialHeight,
  layout,
  placingItemId,
  placement,
}: {
  width: number;
  height: number;
  layout: PlacedCell[];
  placingItemId: string | null;
  placement: IslandPlacement;
}) {
  const { scale } = useResponsive();
  const [measured, setMeasured] = useState<{ width: number; height: number } | null>(null);
  const [zoomState, setZoomState] = useState<{ stage: number; value: number }>({ stage: 0, value: 1 });
  const width = measured?.width ?? initialWidth;
  const height = measured?.height ?? initialHeight;
  const { islandStage } = usePlayState();
  const stage = toIslandStage(islandStage);
  const art = ISLAND_STAGE_ART[stage];
  const fit = getIslandFit(stage, width, height, scale(ISLAND_PADDING));
  const u = fit.unit;
  const islandW = fit.width;
  const islandH = fit.height;
  const pixels = fit.pixels;
  const crisp = fit.crisp;
  const level = zoomState.stage === stage ? zoomState.value : 1;
  const ru = u * level;
  const rLeft = snapPx(width / 2 + (fit.left - width / 2) * level);
  const rTop = snapPx(height / 2 + (fit.top - height / 2) * level);
  const devicePerArt = ru * RATIO;
  const visible = layout.filter((entry) => cellOnLand(stage, entry));
  const placing = placingItemId != null;
  const placingItem = placingItemId ? getShopItem(placingItemId) : null;

  const { ghost, ghostBlock, menuItemId } = placement;

  const grid: { cell: IslandCell; ok: boolean }[] = [];
  if (placingItemId) {
    const range = cellRange(stage);
    for (let y = range.y0; y <= range.y1; y += 1) {
      for (let x = range.x0; x <= range.x1; x += 1) {
        const block = cellBlock(stage, { x, y }, layout, placingItemId);
        if (block === 'sea' && !cellTouchesLand(stage, { x, y })) {
          continue;
        }
        grid.push({ cell: { x, y }, ok: block == null });
      }
    }
  }

  const live = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startLive = useSharedValue(1);
  const startTx = useSharedValue(0);
  const startTy = useSharedValue(0);

  const toIsland = (x: number, y: number) => ({
    x: ((x - width / 2 - tx.value) / live.value + width / 2 - rLeft) / ru,
    y: ((y - height / 2 - ty.value) / live.value + height / 2 - rTop) / ru,
  });

  const moveGhost = (x: number, y: number) => {
    if (!placingItemId) {
      return;
    }
    const point = toIsland(x, y);
    const cell = cellAtPoint(stage, point.x, point.y);
    if (!ghost || cell.x !== ghost.x || cell.y !== ghost.y) {
      placement.setGhost(cell);
    }
  };

  const tapAt = (x: number, y: number) => {
    const point = toIsland(x, y);
    const cell = cellAtPoint(stage, point.x, point.y);
    const hit = visible.find((entry) => entry.x === cell.x && entry.y === cell.y);
    placement.setMenuItemId(hit ? hit.itemId : null);
  };

  const commitZoom = (value: number) => {
    setZoomState({ stage, value });
  };

  useLayoutEffect(() => {
    live.set(1);
  }, [level, live]);

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      startLive.value = live.value;
    })
    .onUpdate((e) => {
      const total = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, startLive.value * e.scale * level));
      live.set(total / level);
      tx.value = clampPan(tx.value, total, width, islandW);
      ty.value = clampPan(ty.value, total, height, islandH);
    })
    .onEnd(() => {
      const target = snapZoom(live.value * level, pixels, crisp);
      live.set(target / level);
      tx.value = snapPx(clampPan(tx.value, target, width, islandW));
      ty.value = snapPx(clampPan(ty.value, target, height, islandH));
      runOnJS(commitZoom)(target);
    });

  const cameraPan = Gesture.Pan()
    .minDistance(8)
    .minPointers(placing ? 2 : 1)
    .averageTouches(true)
    .onBegin(() => {
      startTx.value = tx.value;
      startTy.value = ty.value;
    })
    .onUpdate((e) => {
      tx.value = clampPan(startTx.value + e.translationX, live.value * level, width, islandW);
      ty.value = clampPan(startTy.value + e.translationY, live.value * level, height, islandH);
    })
    .onEnd(() => {
      tx.value = snapPx(tx.value);
      ty.value = snapPx(ty.value);
    });

  const decorPan = Gesture.Pan()
    .enabled(placing)
    .maxPointers(1)
    .minDistance(0)
    .onBegin((e) => {
      runOnJS(moveGhost)(e.x, e.y);
    })
    .onUpdate((e) => {
      runOnJS(moveGhost)(e.x, e.y);
    });

  const tap = Gesture.Tap()
    .enabled(!placing)
    .onEnd((e) => {
      runOnJS(tapAt)(e.x, e.y);
    });

  const gesture = placing
    ? Gesture.Simultaneous(pinch, cameraPan, decorPan)
    : Gesture.Simultaneous(pinch, Gesture.Race(cameraPan, tap));

  const cameraStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: live.value }],
  }));

  const at = (box: IslandBox) => ({
    position: 'absolute' as const,
    left: box.left * ru,
    top: box.top * ru,
    width: box.width * ru,
    height: box.height * ru,
  });

  const volcano = islandVolcanoSprite(stage);
  const forest = islandForestBox(stage);
  const layers: Layer[] = [
    {
      key: 'volcano',
      bottom: volcano.top + volcano.height,
      node: <Image key="volcano" source={pickArt(VOLCANO_IMAGES, devicePerArt)} style={{ ...at(volcano), ...crispStyle }} contentFit="fill" />,
    },
  ];
  if (forest) {
    layers.push({
      key: 'forest',
      bottom: forest.top + forest.height,
      node: <Image key="forest" source={pickArt(FOREST_IMAGES, devicePerArt)} style={{ ...at(forest), ...crispStyle }} contentFit="fill" />,
    });
  }
  for (const entry of visible) {
    if (entry.itemId === placingItemId) {
      continue;
    }
    const item = getShopItem(entry.itemId);
    if (!item) {
      continue;
    }
    const box = cellBox(stage, entry);
    const chosen = entry.itemId === menuItemId;
    layers.push({
      key: `decor-${entry.itemId}`,
      bottom: box.top + box.height,
      node: (
        <View
          key={`decor-${entry.itemId}`}
          pointerEvents="none"
          style={{ ...at(box), borderWidth: chosen ? scale(2) : 0, borderColor: walkColor.gold }}>
          <ShopItemSprite id={item.sprite} size={ISLAND_CELL * ru - (chosen ? scale(4) : 0)} />
        </View>
      ),
    });
  }
  layers.sort((a, b) => a.bottom - b.bottom);

  const ghostBox = ghost ? cellBox(stage, ghost) : null;

  return (
    <View
      style={{ flex: 1, overflow: 'hidden', backgroundColor: PREVIEW_SKY }}
      onLayout={(e) => {
        const next = e.nativeEvent.layout;
        if (next.width > 0 && next.height > 0 && (next.width !== width || next.height !== height)) {
          setMeasured({ width: next.width, height: next.height });
        }
      }}>
      <GestureDetector gesture={gesture}>
        <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
          <Reanimated.View style={[{ width, height }, cameraStyle]}>
            <View
              style={{
                position: 'absolute',
                left: rLeft,
                top: rTop,
                width: art.width * ru,
                height: art.height * ru,
              }}>
              <Image
                source={pickArt(STAGE_IMAGES[stage], devicePerArt)}
                style={{ position: 'absolute', width: art.width * ru, height: art.height * ru, ...crispStyle }}
                contentFit="fill"
              />
              {layers.map((layer) => layer.node)}
              {grid.map(({ cell, ok }) => (
                <View
                  key={`cell-${cell.x}-${cell.y}`}
                  pointerEvents="none"
                  style={{
                    ...at(cellBox(stage, cell)),
                    borderWidth: GRID_HAIR,
                    borderColor: GRID_LINE,
                    backgroundColor: ok ? CELL_OK : CELL_NO,
                  }}
                />
              ))}
              {placingItem && ghostBox ? (
                <View
                  pointerEvents="none"
                  style={{
                    ...at(ghostBox),
                    borderWidth: scale(2),
                    borderColor: ghostBlock ? walkColor.black : walkColor.white,
                    backgroundColor: ghostBlock ? GHOST_NO : GHOST_OK,
                  }}>
                  <View style={{ opacity: GHOST_OPACITY }}>
                    <ShopItemSprite id={placingItem.sprite} size={ISLAND_CELL * ru - scale(4)} />
                  </View>
                </View>
              ) : null}
            </View>
          </Reanimated.View>
        </View>
      </GestureDetector>
    </View>
  );
}

export function StorePlacementBar({
  placingItemId,
  placement,
  onPlace,
  onCancel,
}: {
  placingItemId: string;
  placement: IslandPlacement;
  onPlace: (itemId: string, cell: IslandCell) => void;
  onCancel: () => void;
}) {
  const { scale } = useResponsive();
  const { ghost, ghostBlock } = placement;
  const item = getShopItem(placingItemId);
  return (
    <View style={{ gap: scale(6) }}>
      <WalkText size={12} center>
        {item ? `${item.name}, 어디 놓으카마씸?` : '어디 놓으카마씸?'}
      </WalkText>
      <View style={{ flexDirection: 'row', gap: scale(8) }}>
        <View style={{ flex: 1 }}>
          <WalkButton
            label="여기 놓게"
            disabled={ghostBlock != null || !ghost}
            onPress={() => {
              if (ghost && !ghostBlock) {
                placement.clearGhost();
                onPlace(placingItemId, ghost);
              }
            }}
            height={36}
            textSize={13}
          />
        </View>
        <View style={{ flex: 1 }}>
          <WalkButton
            label="호꼼 이따가"
            tone="beige"
            onPress={() => {
              placement.clearGhost();
              onCancel();
            }}
            height={36}
            textSize={13}
          />
        </View>
      </View>
    </View>
  );
}

export function StoreDecorMenu({
  placement,
  onMove,
  onRemove,
}: {
  placement: IslandPlacement;
  onMove: (itemId: string) => void;
  onRemove: (itemId: string) => void;
}) {
  const { scale } = useResponsive();
  const { menuItemId, setMenuItemId } = placement;
  const item = menuItemId ? getShopItem(menuItemId) : null;
  if (!item || !menuItemId) {
    return null;
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        padding: scale(6),
        backgroundColor: walkColor.panel,
        borderWidth: scale(2),
        borderColor: walkColor.black,
      }}>
      <View style={{ flex: 1 }}>
        <WalkText size={12} numberOfLines={1}>
          {item.name}
        </WalkText>
      </View>
      <WalkButton
        label="옮기게"
        width={64}
        height={30}
        textSize={12}
        onPress={() => {
          setMenuItemId(null);
          onMove(menuItemId);
        }}
      />
      <WalkButton
        label="거두게"
        tone="beige"
        width={64}
        height={30}
        textSize={12}
        onPress={() => {
          setMenuItemId(null);
          onRemove(menuItemId);
        }}
      />
      <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={8} onPress={() => setMenuItemId(null)}>
        <WalkText size={14}>✕</WalkText>
      </Pressable>
    </View>
  );
}

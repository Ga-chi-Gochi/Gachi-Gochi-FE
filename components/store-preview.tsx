import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { GyulsaeWear } from '@/components/gyulsae-wear';
import { usePixelNotice } from '@/components/pixel-notice';
import { usePlayState } from '@/components/play-state';
import { StoreDecorMenu, StoreIslandView, StorePlacementBar, useIslandPlacement } from '@/components/store-island-view';
import type { IslandCell, PlacedCell } from '@/constants/island-cells';
import { pixel } from '@/constants/pixel-theme';
import type { StorePreviewTab } from '@/constants/store-items';
import { uiWire } from '@/constants/ui-assets';
import { WEAR_ART_PIXELS } from '@/constants/wear-art';
import { useResponsive } from '@/hooks/use-responsive';
import { snapArt, snapWireUnit } from '@/lib/pixel-snap';

const COLLECTION_ROUTE = '/collection?from=store' as Href;
const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

/** 미리보기 크기는 와이어프레임(361×280). 배경은 원래처럼(풀숲 무늬 판 그림은 쓰지 않음) */
const BOARD = { width: 361, height: 280, inner: 8 };
const CHARACTER_SHARE = 0.55;
const GROUND_SHARE = 1 / 3;
const PREVIEW_SKY = '#CFEAF5';
const GRASS = { main: '#64B062', edge: '#3F9A5A' };
const GRASS_TUFTS: [number, number][] = [
  [8, 4],
  [21, 9],
  [33, 3],
  [70, 5],
  [83, 10],
  [92, 3],
];
const SHADOW_ROWS: [number, number][] = [
  [9, 30],
  [7, 31],
];
const SHADOW_COLOR = 'rgba(26,21,32,0.22)';

/** 캐릭터 미리보기: 원래처럼 하늘 + 잔디 바닥 + 발밑 그림자 */
function StoreCharacterView({ size, height, selectedItemId }: { size: number; height: number; selectedItemId: string | null }) {
  const { growthStage, equipped } = usePlayState();
  const crispSize = snapArt(size, WEAR_ART_PIXELS);
  const dot = crispSize / WEAR_ART_PIXELS;
  const groundTop = Math.round(height * (1 - GROUND_SHARE));
  return (
    <View style={{ flex: 1, backgroundColor: PREVIEW_SKY }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: groundTop, bottom: 0, backgroundColor: GRASS.main }}>
        <View style={{ height: dot, backgroundColor: GRASS.edge }} />
        {GRASS_TUFTS.map(([x, y], index) => (
          <View
            key={index}
            style={{ position: 'absolute', left: `${x}%`, top: dot * y, width: dot, height: dot * 2, backgroundColor: GRASS.edge }}
          />
        ))}
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: crispSize, height: crispSize }}>
          {SHADOW_ROWS.map(([inset, row]) => (
            <View
              key={row}
              style={{
                position: 'absolute',
                left: dot * inset,
                right: dot * inset,
                top: dot * row,
                height: dot,
                backgroundColor: SHADOW_COLOR,
              }}
            />
          ))}
          <GyulsaeWear level={growthStage.level} size={crispSize} equipped={equipped} preview={selectedItemId} />
        </View>
      </View>
    </View>
  );
}

export function StorePreview({
  tab,
  selectedItemId = null,
  layout,
  placingItemId,
  onPlace,
  onCancelPlace,
  onMove,
  onRemove,
}: {
  tab: StorePreviewTab;
  selectedItemId?: string | null;
  layout: PlacedCell[];
  placingItemId: string | null;
  onPlace: (itemId: string, cell: IslandCell) => void;
  onCancelPlace: () => void;
  onMove: (itemId: string) => void;
  onRemove: (itemId: string) => void;
}) {
  const { width, factor, scale } = useResponsive();
  const notice = usePixelNotice();
  const placement = useIslandPlacement(layout, placingItemId);
  const u = snapWireUnit(Math.min(factor, (width - 32) / BOARD.width));
  const boardW = BOARD.width * u;
  const boardH = BOARD.height * u;
  const inner = BOARD.inner * u;
  const border = scale(pixel.border);

  return (
    <View style={{ gap: scale(8), alignItems: 'center' }}>
      <View
        style={{
          width: boardW,
          height: boardH,
          borderWidth: border,
          borderColor: pixel.ink,
          backgroundColor: pixel.sky,
          overflow: 'hidden',
        }}>
        {tab === 'island' ? (
          <StoreIslandView width={boardW - border * 2} height={boardH - border * 2} layout={layout} placingItemId={placingItemId} placement={placement} />
        ) : (
          <StoreCharacterView size={(boardH - border * 2) * CHARACTER_SHARE} height={boardH - border * 2} selectedItemId={selectedItemId} />
        )}

        {tab === 'character' ? (
          <View pointerEvents="box-none" style={{ position: 'absolute', right: inner, bottom: inner + 4 * u }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="캐릭터 바꾸기"
              onPress={() => router.push(COLLECTION_ROUTE)}
              style={({ pressed }) => ({ width: 108 * u, height: 28 * u, opacity: pressed ? 0.8 : 1 })}>
              <Image source={uiWire.btnTextSmall} style={{ position: 'absolute', width: 108 * u, height: 28 * u, ...crispStyle }} contentFit="fill" />
              <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 2 * u }}>
                <GalmuriText size={10} center>
                  캐릭터 바꾸기
                </GalmuriText>
              </View>
            </Pressable>
          </View>
        ) : null}
        {notice.element}
      </View>
      {tab === 'island' && placingItemId ? (
        <View style={{ alignSelf: 'stretch', paddingHorizontal: scale(16) }}>
          <StorePlacementBar placingItemId={placingItemId} placement={placement} onPlace={onPlace} onCancel={onCancelPlace} />
        </View>
      ) : null}
      {tab === 'island' && !placingItemId ? (
        <View style={{ alignSelf: 'stretch', paddingHorizontal: scale(16) }}>
          <StoreDecorMenu placement={placement} onMove={onMove} onRemove={onRemove} />
        </View>
      ) : null}
    </View>
  );
}

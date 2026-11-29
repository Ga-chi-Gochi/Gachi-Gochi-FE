import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import { GyulsaeWear } from '@/components/gyulsae-wear';
import { PixelText } from '@/components/pixel/pixel-ui';
import { usePixelNotice } from '@/components/pixel-notice';
import { usePlayState } from '@/components/play-state';
import { StoreDecorMenu, StoreIslandView, StorePlacementBar, useIslandPlacement } from '@/components/store-island-view';
import type { IslandCell, PlacedCell } from '@/constants/island-cells';
import { pixel } from '@/constants/pixel-theme';
import type { StorePreviewTab } from '@/constants/store-items';
import { WEAR_ART_PIXELS } from '@/constants/wear-art';
import { useResponsive } from '@/hooks/use-responsive';
import { snapArt } from '@/lib/pixel-snap';

const CHARACTER_SHARE = 0.7;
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
const COLLECTION_ROUTE = '/collection?from=store' as Href;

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
  const { scale, width } = useResponsive();
  const notice = usePixelNotice();
  const previewWidth = width - scale(32) - scale(pixel.border) * 2;
  const previewHeight = scale(210);
  const placement = useIslandPlacement(layout, placingItemId);

  return (
    <View style={{ gap: scale(8) }}>
      <View
        style={{
          height: previewHeight + scale(pixel.border) * 2,
          borderWidth: scale(pixel.border),
          borderColor: pixel.ink,
          backgroundColor: pixel.sky,
          overflow: 'hidden',
        }}>
        {tab === 'island' ? (
          <StoreIslandView
            width={previewWidth}
            height={previewHeight}
            layout={layout}
            placingItemId={placingItemId}
            placement={placement}
          />
        ) : (
          <StoreCharacterView size={previewHeight * CHARACTER_SHARE} height={previewHeight} selectedItemId={selectedItemId} />
        )}

        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: scale(10),
            right: scale(10),
            bottom: scale(10),
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          }}>
          <View />
          {tab === 'character' ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(COLLECTION_ROUTE)}
              style={{
                paddingHorizontal: scale(10),
                paddingVertical: scale(6),
                borderWidth: scale(2),
                borderColor: pixel.ink,
                backgroundColor: pixel.white,
              }}>
              <PixelText size={11}>캐릭터 바꾸기</PixelText>
            </Pressable>
          ) : null}
        </View>
        {notice.element}
      </View>
      {tab === 'island' && placingItemId ? (
        <StorePlacementBar placingItemId={placingItemId} placement={placement} onPlace={onPlace} onCancel={onCancelPlace} />
      ) : null}
      {tab === 'island' && !placingItemId ? <StoreDecorMenu placement={placement} onMove={onMove} onRemove={onRemove} /> : null}
    </View>
  );
}

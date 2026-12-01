import { Pressable, View } from 'react-native';

import { CollectionImage } from '@/components/collection-image';
import { CollectionTags } from '@/components/collection-tags';
import { kitColor, WirePixelBox } from '@/components/gachi-ui/wire-kit';
import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { COLLECTION_TEXT, formatCollectionNo, type CollectionEntry } from '@/constants/collection';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { playSound } from '@/lib/sound';

/** 도감 카드 — 상점 상품 카드(키트 card-product)와 같은 모양. 지금 캐릭터는 키트 선택 카드처럼 주황 외곽선 */
export function CollectionCard({
  entry,
  width,
  discovered,
  current,
  onPress,
}: {
  entry: CollectionEntry;
  width: number;
  discovered: boolean;
  current: boolean;
  onPress: (entry: CollectionEntry) => void;
}) {
  const { scale } = useResponsive();
  const u = useWireUnit();
  const d = 2 * u;
  // 키트 카드처럼 그림 칸은 바깥에서 도트 4칸 안쪽
  const padding = d * 4;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatCollectionNo(entry.no)} ${discovered ? entry.name : COLLECTION_TEXT.notMet}${current ? `, ${COLLECTION_TEXT.current}` : ''}`}
      onPress={() => {
        playSound('ui-tap');
        onPress(entry);
      }}
      style={({ pressed }) => ({ width, opacity: pressed ? 0.85 : 1 })}>
      <WirePixelBox
        outline={current ? kitColor.selected : kitColor.outline}
        highlight={kitColor.light}
        innerShade={kitColor.line}
        base={kitColor.base}
        style={{ paddingHorizontal: padding, paddingTop: padding, paddingBottom: padding + d * 2, gap: scale(4) }}>
        <CollectionImage entry={entry} discovered={discovered} size={width - padding * 2} />
        <WalkText size={10} regular color={walkColor.grayText} style={{ marginTop: scale(4) }}>
          {formatCollectionNo(entry.no)}
        </WalkText>
        <WalkText size={14} color={discovered ? walkColor.ink : walkColor.grayText}>
          {discovered ? entry.name : COLLECTION_TEXT.unknownName}
        </WalkText>
        <View style={{ minHeight: scale(22) }}>{discovered ? <CollectionTags tags={entry.tags} /> : null}</View>
      </WirePixelBox>
    </Pressable>
  );
}

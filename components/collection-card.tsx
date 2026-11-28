import { Pressable, View } from 'react-native';

import { CollectionImage } from '@/components/collection-image';
import { CollectionTags } from '@/components/collection-tags';
import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { COLLECTION_TEXT, formatCollectionNo, type CollectionEntry } from '@/constants/collection';
import { pixel } from '@/constants/pixel-theme';
import { useResponsive } from '@/hooks/use-responsive';

const CURRENT_BG = '#FFE2C7';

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
  const padding = scale(10);
  const borderWidth = scale(current ? 4 : pixel.border);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatCollectionNo(entry.no)} ${discovered ? entry.name : COLLECTION_TEXT.notMet}${current ? `, ${COLLECTION_TEXT.current}` : ''}`}
      onPress={() => onPress(entry)}
      style={({ pressed }) => ({
        width,
        padding,
        gap: scale(6),
        backgroundColor: current ? CURRENT_BG : walkColor.white,
        borderWidth,
        borderColor: current ? pixel.tangerine : walkColor.black,
        opacity: pressed ? 0.85 : 1,
      })}>
      <CollectionImage entry={entry} discovered={discovered} size={width - padding * 2 - borderWidth * 2} />
      <WalkText size={11} color={walkColor.grayText}>
        {formatCollectionNo(entry.no)}
      </WalkText>
      <WalkText size={15} color={discovered ? walkColor.ink : walkColor.grayText}>
        {discovered ? entry.name : COLLECTION_TEXT.unknownName}
      </WalkText>
      <View style={{ minHeight: scale(24) }}>{discovered ? <CollectionTags tags={entry.tags} /> : null}</View>
    </Pressable>
  );
}

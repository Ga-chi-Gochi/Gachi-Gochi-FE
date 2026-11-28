import { View } from 'react-native';

import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { COLLECTION_TAG_COLOR, type CollectionTag } from '@/constants/collection';
import { useResponsive } from '@/hooks/use-responsive';

export function CollectionTags({ tags, center }: { tags: CollectionTag[]; center?: boolean }) {
  const { scale } = useResponsive();

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: scale(4), justifyContent: center ? 'center' : 'flex-start' }}>
      {tags.map((tag) => (
        <View
          key={tag}
          style={{
            paddingHorizontal: scale(6),
            paddingVertical: scale(2),
            borderWidth: scale(2),
            borderColor: walkColor.black,
            backgroundColor: COLLECTION_TAG_COLOR[tag],
          }}>
          <WalkText size={10} color={walkColor.white}>
            {tag}
          </WalkText>
        </View>
      ))}
    </View>
  );
}

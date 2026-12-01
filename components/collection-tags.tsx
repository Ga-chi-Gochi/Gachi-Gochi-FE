import { View } from 'react-native';

import { kitColor } from '@/components/gachi-ui/wire-kit';
import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { COLLECTION_TAG_COLOR, type CollectionTag } from '@/constants/collection';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';

export function CollectionTags({ tags, center }: { tags: CollectionTag[]; center?: boolean }) {
  const { scale } = useResponsive();
  const u = useWireUnit();

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: scale(4), justifyContent: center ? 'center' : 'flex-start' }}>
      {tags.map((tag) => (
        <View
          key={tag}
          style={{
            paddingHorizontal: scale(6),
            paddingVertical: scale(2),
            // 키트처럼 도트 한 칸 외곽선
            borderWidth: u * 2,
            borderColor: kitColor.outline,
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

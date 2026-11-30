import { Image } from 'expo-image';
import { Platform, View } from 'react-native';

import { kitColor } from '@/components/gachi-ui/wire-kit';
import { PixelAligned } from '@/components/pixel-aligned';
import { walkColor } from '@/components/walking/walk-assets';
import { COLLECTION_ART_PIXELS, type CollectionEntry } from '@/constants/collection';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { snapArt } from '@/lib/pixel-snap';

const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;
const ART_SHARE = 0.86;

export function CollectionImage({ entry, discovered, size }: { entry: CollectionEntry; discovered: boolean; size: number }) {
  // 키트 카드 그림 칸: 도트 한 칸 연한 테두리 + 밝은 크림 (예전 하늘색 + 검은 테두리 대신)
  const border = useWireUnit() * 2;
  const art = snapArt((size - border * 2) * ART_SHARE, COLLECTION_ART_PIXELS);

  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: kitColor.light,
        borderWidth: border,
        borderColor: kitColor.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {entry.image ? (
        <PixelAligned>
          <Image
            source={entry.image}
            contentFit="fill"
            tintColor={discovered ? undefined : walkColor.black}
            style={{ width: art, height: art, ...crispStyle }}
          />
        </PixelAligned>
      ) : (
        <View style={{ width: art, height: art, backgroundColor: walkColor.black }} />
      )}
    </View>
  );
}

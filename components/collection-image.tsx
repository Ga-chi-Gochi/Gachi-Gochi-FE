import { Image } from 'expo-image';
import { Platform, View } from 'react-native';

import { PixelAligned } from '@/components/pixel-aligned';
import { walkColor } from '@/components/walking/walk-assets';
import { COLLECTION_ART_PIXELS, type CollectionEntry } from '@/constants/collection';
import { useResponsive } from '@/hooks/use-responsive';
import { snapArt } from '@/lib/pixel-snap';

const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;
const CARD_SKY = '#D6EEF8';
const ART_SHARE = 0.86;

export function CollectionImage({ entry, discovered, size }: { entry: CollectionEntry; discovered: boolean; size: number }) {
  const { scale } = useResponsive();
  const border = scale(2);
  const art = snapArt((size - border * 2) * ART_SHARE, COLLECTION_ART_PIXELS);

  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: CARD_SKY,
        borderWidth: border,
        borderColor: walkColor.black,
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

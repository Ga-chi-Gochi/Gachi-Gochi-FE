import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Animated, Platform, View } from 'react-native';

import { AssetImageButton } from '@/components/gachi-ui/asset-image-button';
import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { usePlayState } from '@/components/play-state';
import { ISLAND_HOME } from '@/constants/routes';
import { uiButtons, uiWire } from '@/constants/ui-assets';
import { galmuri } from '@/constants/gachi-ui';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { useCoinShake } from '@/lib/coin-shake';
import { snapWireUnit } from '@/lib/pixel-snap';

const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

/** 와이어프레임 위 줄: 뒤로 44 · 제목 · 귤 알약(88×28) */
export function StoreHeader({ title = '상점', onBack }: { title?: string; onBack?: () => void }) {
  const { scale, factor } = useResponsive();
  const { coins } = usePlayState();
  const u = useWireUnit();
  // 알약 안 귤은 한 단계 작게 (도트 한 칸은 기기 픽셀 정수배 그대로)
  const coinU = snapWireUnit(factor * 0.8);
  // 귤이 모자라면 귤 칸이 흔들린다 (상점에서 shakeCoins())
  const shakeX = useCoinShake();

  return (
    <View style={{ height: scale(76), justifyContent: 'center', zIndex: 10 }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: scale(22),
          height: scale(32),
          justifyContent: 'center',
        }}>
        {/* 와이어프레임 D16~D20 '상점' = 24 굵게 */}
        <GalmuriText size={24} bold center style={{ fontFamily: galmuri.bold }}>
          {title}
        </GalmuriText>
      </View>
      <View style={{ position: 'absolute', left: scale(16), top: scale(16) }}>
        <AssetImageButton
          source={uiButtons.squareBack}
          label="뒤로"
          width={44}
          height={44}
          onPress={onBack ?? (() => router.navigate(ISLAND_HOME))}
        />
      </View>
      <Animated.View
        accessible
        accessibilityLabel={`귤 ${coins}개`}
        style={{
          position: 'absolute',
          right: scale(16),
          top: scale(38) - 14 * u,
          width: 88 * u,
          height: 28 * u,
          flexDirection: 'row',
          alignItems: 'center',
          transform: [{ translateX: shakeX }],
        }}>
        <Image
          source={uiWire.hudPill}
          style={{ position: 'absolute', width: 88 * u, height: 28 * u, ...crispStyle }}
          contentFit="fill"
        />
        <Image
          source={uiWire.coinS}
          style={{ marginLeft: 11 * u, width: 18 * coinU, height: 20 * coinU, ...crispStyle }}
          contentFit="fill"
        />
        <View style={{ flex: 1, paddingRight: scale(6) }}>
          <GalmuriText size={12} center numberOfLines={1}>
            {coins}
          </GalmuriText>
        </View>
      </Animated.View>
    </View>
  );
}

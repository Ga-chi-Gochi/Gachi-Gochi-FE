import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { kitColor, WireBox, WireButton, wireColor, WirePixelBox } from '@/components/gachi-ui/wire-kit';
import { PixelSprite } from '@/components/pixel/pixel-sprite';
import { gachiUi, galmuri } from '@/constants/gachi-ui';
import { getGochiEgg, GOCHI_EGG_RARITY_LABEL } from '@/constants/gochi-eggs';
import { pixel } from '@/constants/pixel-theme';
import { useResponsive } from '@/hooks/use-responsive';
import { playSound } from '@/lib/sound';

const PANEL = { width: 320, side: 24, egg: 120 };

type ExploreEggRewardProps = {
  eggId: string;
  eggCount: number;
  isNewType: boolean;
  onDone: () => void;
};

/** 다마고치풍 고치 알 등장 — 픽셀 알 흔들림 → 팝 */
export function ExploreEggReward({ eggId, eggCount, isNewType, onDone }: ExploreEggRewardProps) {
  useEffect(() => {
    playSound('egg-reward');
  }, []);
  const { scale, width } = useResponsive();
  const egg = getGochiEgg(eggId);
  const wobble = useSharedValue(0);
  const pop = useSharedValue(0.72);

  useEffect(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    wobble.value = withSequence(
      withTiming(-10, { duration: 90, easing: Easing.inOut(Easing.quad) }),
      withTiming(10, { duration: 90, easing: Easing.inOut(Easing.quad) }),
      withTiming(-8, { duration: 80, easing: Easing.inOut(Easing.quad) }),
      withTiming(8, { duration: 80, easing: Easing.inOut(Easing.quad) }),
      withTiming(-5, { duration: 70, easing: Easing.inOut(Easing.quad) }),
      withTiming(0, { duration: 70, easing: Easing.inOut(Easing.quad) }),
    );
    pop.value = withSequence(
      withTiming(0.72, { duration: 0 }),
      withTiming(1.16, { duration: 420, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }),
    );
    const haptic = setTimeout(() => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 480);
    return () => clearTimeout(haptic);
  }, [pop, wobble]);

  const eggStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wobble.value}deg` }, { scale: pop.value }],
  }));

  const panelWidth = Math.min(scale(PANEL.width), width - scale(PANEL.side) * 2);
  const line = (height: number) => ({
    fontFamily: galmuri.bold,
    lineHeight: scale(height),
    alignSelf: 'stretch' as const,
  });

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: pixel.dim,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}>
      {/* 성장 창·보상 창과 같은 키트 나무 판 + 키트 카드 + 키트 초록 버튼 */}
      <WireBox
        style={{
          width: panelWidth,
          paddingHorizontal: scale(26),
          paddingTop: scale(22),
          paddingBottom: scale(28),
          alignItems: 'center',
          gap: scale(10),
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: scale(6) }}>
          <GalmuriText size={11} bold color={wireColor.sub} style={{ fontFamily: galmuri.bold }}>
            탐험 보상
          </GalmuriText>
          {isNewType ? <KitChip label="NEW" fill={kitColor.selected} color={wireColor.white} /> : null}
        </View>

        {/* 알 칸: 키트 카드의 그림 칸과 같은 연한 테두리 + 밝은 크림 */}
        <WirePixelBox
          fill={kitColor.light}
          highlight={kitColor.line}
          base={kitColor.base}
          style={{
            width: scale(PANEL.egg),
            height: scale(PANEL.egg + 6),
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Animated.View style={eggStyle}>
            <PixelSprite id={egg?.sprite ?? 'egg'} size={scale(88)} />
          </Animated.View>
        </WirePixelBox>

        <GalmuriText size={17} bold center color={wireColor.ink} style={line(22)}>
          {egg?.name ?? '고치 알'}을 얻었수다!
        </GalmuriText>
        <GalmuriText size={12} center color={wireColor.sub} style={{ lineHeight: scale(18), alignSelf: 'stretch' }}>
          {egg?.detail ?? '숲에서 데려온 알이에요.'}
        </GalmuriText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: scale(8) }}>
          {egg ? <KitChip label={GOCHI_EGG_RARITY_LABEL[egg.rarity]} /> : null}
          <GalmuriText size={11} bold color={gachiUi.greenDeep} style={{ fontFamily: galmuri.bold }}>
            보유 알 {eggCount}개
          </GalmuriText>
        </View>
        <View style={{ alignSelf: 'stretch', marginTop: scale(4) }}>
          <WireButton label="받았수다" size="stretch" onPress={onDone} />
        </View>
      </WireBox>
    </View>
  );
}

/** 작은 이름표 (키트 색 도트 상자) */
function KitChip({
  label,
  fill = kitColor.fill,
  color = wireColor.ink,
}: {
  label: string;
  fill?: string;
  color?: string;
}) {
  const { scale } = useResponsive();
  return (
    <WirePixelBox fill={fill} style={{ paddingHorizontal: scale(8), paddingVertical: scale(3) }}>
      <GalmuriText size={10} bold color={color} style={{ fontFamily: galmuri.bold }}>
        {label}
      </GalmuriText>
    </WirePixelBox>
  );
}

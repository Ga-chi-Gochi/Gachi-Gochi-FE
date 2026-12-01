import { type ReactNode } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenEnter } from '@/components/screen-enter';
import { pixel } from '@/constants/pixel-theme';
import { useResponsive } from '@/hooks/use-responsive';
import { playButtonSound } from '@/lib/sound';

/** background 를 주면 그 색으로 깐다 (상점·도감처럼 와이어프레임 크림 바탕) */
export function PixelScreen({
  children,
  sky = true,
  background,
}: {
  children: ReactNode;
  sky?: boolean;
  background?: string;
}) {
  return (
    <ScreenEnter style={{ backgroundColor: background ?? (sky ? pixel.sky : pixel.paper) }}>
      <View style={{ flex: 1, backgroundColor: background ?? (sky ? pixel.sky : pixel.paper) }}>
        {sky ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              left: 0,
              height: '42%',
              backgroundColor: pixel.skyDeep,
              opacity: 0.35,
            }}
          />
        ) : null}
        <SafeAreaView style={{ flex: 1 }}>{children}</SafeAreaView>
      </View>
    </ScreenEnter>
  );
}

export function PixelPanel({
  children,
  style,
  tone = 'panel',
}: {
  children: ReactNode;
  style?: ViewStyle;
  tone?: 'panel' | 'dark' | 'lava';
}) {
  const { scale } = useResponsive();
  const backgroundColor = tone === 'dark' ? pixel.ink : tone === 'lava' ? pixel.lavaDeep : pixel.panel;
  return (
    <View
      style={[
        {
          backgroundColor,
          borderWidth: scale(pixel.border),
          borderColor: pixel.ink,
          padding: scale(12),
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function PixelText({
  children,
  size = 14,
  color = pixel.ink,
  center,
  weight = '800',
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  center?: boolean;
  /** 숫자·버튼은 800, 설명 문장은 500 */
  weight?: '800' | '500';
}) {
  const { scale } = useResponsive();
  return (
    <Text
      style={{
        color,
        fontSize: scale(size),
        fontWeight: weight,
        letterSpacing: 0.4,
        textAlign: center ? 'center' : 'left',
      }}>
      {children}
    </Text>
  );
}

export function PixelButton({
  label,
  onPress,
  disabled,
  tone = 'orange',
  large = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'orange' | 'green' | 'ghost';
  /** 화면의 주 버튼용. 기본 44px 대신 56px */
  large?: boolean;
}) {
  const { scale } = useResponsive();
  const backgroundColor = disabled
    ? pixel.ash
    : tone === 'green'
      ? pixel.leaf
      : tone === 'ghost'
        ? pixel.white
        : pixel.tangerine;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={() => {
        playButtonSound(label);
        onPress();
      }}
      style={{
        minHeight: scale(large ? 56 : 44),
        paddingHorizontal: scale(14),
        paddingVertical: scale(10),
        backgroundColor,
        borderWidth: scale(pixel.border),
        borderColor: pixel.ink,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <PixelText size={large ? 16 : 13} color={tone === 'ghost' && !disabled ? pixel.ink : pixel.white}>
        {label}
      </PixelText>
    </Pressable>
  );
}

export function PixelChip({
  label,
  color = pixel.ink,
  bg = pixel.white,
}: {
  label: string;
  color?: string;
  bg?: string;
}) {
  const { scale } = useResponsive();
  return (
    <View
      style={{
        backgroundColor: bg,
        borderWidth: scale(2),
        borderColor: pixel.ink,
        paddingHorizontal: scale(8),
        paddingVertical: scale(3),
      }}>
      <PixelText size={11} color={color}>
        {label}
      </PixelText>
    </View>
  );
}

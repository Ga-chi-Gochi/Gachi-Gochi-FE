import { Image } from 'expo-image';
import { Platform, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { WireButton } from '@/components/gachi-ui/wire-kit';
import { uiButtons, type UiIconButtonKind } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';

const pixelImageStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

type ButtonTone = 'green' | 'beige' | 'gray';
type ButtonWidth = 'hug' | 'wide';

type GachiButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: ButtonTone;
  /** wide = 시작허게·보상 받게 급 넓은 버튼 */
  width?: ButtonWidth;
  style?: StyleProp<ViewStyle>;
};

/**
 * 글자 버튼. 와이어프레임 키트 버튼 그림(초록·베이지)을 늘려 쓴다 (`WireButton`).
 * 예전엔 둥근 모서리 + 얇은 테두리를 코드로 그려서 키트 버튼과 모양이 달랐다.
 */
export function GachiButton({
  label,
  onPress,
  disabled = false,
  tone = 'green',
  width = 'hug',
  style,
}: GachiButtonProps) {
  return (
    <WireButton
      label={label}
      onPress={onPress}
      disabled={disabled || tone === 'gray'}
      tone={tone === 'beige' ? 'beige' : 'green'}
      size={width === 'wide' ? 'wide' : 'hug'}
      style={style}
    />
  );
}

type GachiIconButtonProps = {
  kind: UiIconButtonKind;
  label: string;
  onPress: () => void;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 아이콘이 그림에 들어 있는 사각·원형 버튼 에셋 */
export function GachiIconButton({
  kind,
  label,
  onPress,
  size = 32,
  disabled = false,
  style,
}: GachiIconButtonProps) {
  const { scale } = useResponsive();
  const side = scale(size);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [{ opacity: pressed || disabled ? 0.75 : 1 }, style]}>
      <Image
        source={uiButtons[kind]}
        style={{ width: side, height: side, ...pixelImageStyle }}
        contentFit="contain"
      />
    </Pressable>
  );
}

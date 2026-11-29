import { Image, type ImageSource } from 'expo-image';
import { Platform, Pressable, View } from 'react-native';

import { PixelAligned } from '@/components/pixel-aligned';
import { useResponsive } from '@/hooks/use-responsive';
import { snapArt } from '@/lib/pixel-snap';

const BUTTON_ART_PIXELS = 32;
const SUB_SIZE = 34;
const SUB_GAP = 6;
const SUB_TOP = 22;
const CLOSE_SIZE = 20;
const CLOSE_CLEAR = 2;
const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

function MenuIcon({
  label,
  source,
  slot,
  size,
  selected,
  onPress,
}: {
  label: string;
  source: ImageSource;
  slot: number;
  size: number;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({ width: slot, height: slot, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
      <PixelAligned>
        <Image source={source} style={{ width: size, height: size, ...crispStyle }} contentFit="fill" />
      </PixelAligned>
    </Pressable>
  );
}

export function HomeMenuColumn({
  soundOn,
  onClose,
  onProfile,
  onSettings,
  onToggleSound,
}: {
  soundOn?: boolean;
  onClose: () => void;
  onProfile: () => void;
  onSettings: () => void;
  onToggleSound: () => void;
}) {
  const { scale } = useResponsive();
  const slot = scale(SUB_SIZE);
  const icon = snapArt(slot, BUTTON_ART_PIXELS);
  const close = snapArt(scale(CLOSE_SIZE), BUTTON_ART_PIXELS);
  const top = scale(SUB_TOP);
  const iconInset = (slot - icon) / 2;
  const closeOffset = iconInset - scale(CLOSE_CLEAR) - close;

  return (
    <View style={{ gap: scale(SUB_GAP), paddingTop: top }}>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: closeOffset, top: top + closeOffset, zIndex: 1 }}>
        <MenuIcon label="닫기" source={require('@/assets/ui/buttons/btn-square-close.png')} slot={close} size={close} onPress={onClose} />
      </View>
      <MenuIcon label="내 정보" source={require('@/assets/ui/buttons/btn-square-profile.png')} slot={slot} size={icon} onPress={onProfile} />
      <MenuIcon label="알림 설정" source={require('@/assets/ui/buttons/btn-square-settings.png')} slot={slot} size={icon} onPress={onSettings} />
      <MenuIcon
        label={soundOn === false ? '소리 켜기' : '소리 끄기'}
        source={require('@/assets/ui/buttons/btn-square-sound.png')}
        slot={slot}
        size={icon}
        selected={soundOn !== false}
        onPress={onToggleSound}
      />
    </View>
  );
}

import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { NineSliceImage } from '@/components/gachi-ui/nine-slice-image';
import { uiWire } from '@/constants/ui-assets';
import { wireSlices } from '@/constants/wire-slices';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { playButtonSound } from '@/lib/sound';

/** 와이어프레임 상점 색 */
export const storeWire = {
  ink: '#3A2A1E',
  sub: '#786048',
  cream: '#F5E6C9',
  line: '#5A3E28',
  box: '#FFF3D6',
  dim: 'rgba(24,16,10,0.45)',
} as const;

const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

/** 와이어프레임 도트 팝업 판(popup-panel). 내용 높이에 맞춰 가운데만 늘린다 */
export function StoreWirePanel({ width = 329, children }: { width?: number; children: ReactNode }) {
  const { scale, width: screenWidth } = useResponsive();
  const u = useWireUnit();
  const panelWidth = Math.min(scale(width), screenWidth - scale(24));
  const [height, setHeight] = useState(0);

  return (
    <View style={{ width: panelWidth }} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      {height > 0 ? (
        <NineSliceImage
          source={uiWire.popupPanel}
          art={{ width: 328, height: 300 }}
          inset={20}
          slices={wireSlices.popupPanel}
          unit={u}
          width={panelWidth}
          height={height}
          style={{ position: 'absolute', left: 0, top: 0 }}
        />
      ) : null}
      <View style={{ paddingHorizontal: scale(24), paddingTop: scale(26), paddingBottom: scale(24), alignItems: 'center', gap: scale(12) }}>
        {children}
      </View>
    </View>
  );
}

/** 팝업을 화면 가운데에 띄우는 어둡게 깐 바탕 */
export function StoreWireBackdrop({ children }: { children: ReactNode }) {
  return (
    <View
      accessibilityViewIsModal
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: storeWire.dim, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </View>
  );
}

/** 와이어프레임 글자 버튼(btn-text-primary 초록 / secondary 베이지) — 폭은 부모를 꽉 채운다 */
export function StoreWireButton({
  label,
  kind = 'primary',
  coin,
  disabled = false,
  onPress,
}: {
  label: string;
  kind?: 'primary' | 'secondary';
  coin?: number;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const { scale } = useResponsive();
  const u = useWireUnit();
  const [width, setWidth] = useState(0);
  const height = 36 * u;
  const color = kind === 'primary' ? '#FFFFFF' : storeWire.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={coin != null ? `${label} 귤 ${coin}개` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        playButtonSound(label);
        onPress?.();
      }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={({ pressed }) => ({ alignSelf: 'stretch', height, opacity: disabled ? 0.55 : pressed ? 0.8 : 1 })}>
      {width > 0 ? (
        <NineSliceImage
          source={kind === 'primary' ? uiWire.btnTextPrimary : uiWire.btnTextSecondary}
          art={{ width: 144, height: 36 }}
          inset={12}
          slices={kind === 'primary' ? wireSlices.btnTextPrimary : wireSlices.btnTextSecondary}
          unit={u}
          width={width}
          height={height}
          style={{ position: 'absolute' }}
        />
      ) : null}
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: scale(6), paddingBottom: scale(3) }}>
        <GalmuriText size={13} color={color}>
          {label}
        </GalmuriText>
        {coin != null ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: scale(3) }}>
            <Image source={uiWire.coinS} style={{ width: 18 * u, height: 20 * u, ...crispStyle }} contentFit="fill" />
            <GalmuriText size={13} color={color}>
              {coin}
            </GalmuriText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

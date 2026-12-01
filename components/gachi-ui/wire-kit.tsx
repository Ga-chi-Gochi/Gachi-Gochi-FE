import { useState, type ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { NineSliceImage } from '@/components/gachi-ui/nine-slice-image';
import { galmuri } from '@/constants/gachi-ui';
import { uiWire } from '@/constants/ui-assets';
import { wireSlices } from '@/constants/wire-slices';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { playButtonSound } from '@/lib/sound';

/** 와이어프레임 키트 색 (popup-panel·버튼 그림에서 뽑음) */
export const wireColor = {
  outline: '#2B1D14',
  wood: '#B07A48',
  woodDark: '#5E3B20',
  cream: '#F6E3B8',
  ink: '#3A2A1E',
  sub: '#786048',
  white: '#FFFFFF',
} as const;

/** 나무 테두리 도트 판(popup-panel). 크기는 내용에 맞추고 가운데만 늘린다 */
export function WireBox({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const u = useWireUnit();
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      // 판 크기를 재기 전 첫 화면엔 글자만 먼저 보였다가 판이 뒤늦게 그려져 깜빡였다 → 잴 때까지 숨김
      style={[style, size.width > 0 ? null : { opacity: 0 }]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
      }}>
      {size.width > 0 ? (
        <NineSliceImage
          source={uiWire.popupPanel}
          art={{ width: 328, height: 300 }}
          inset={20}
          slices={wireSlices.popupPanel}
          unit={u}
          width={size.width}
          height={size.height}
          style={{ position: 'absolute', left: 0, top: 0 }}
        />
      ) : null}
      {children}
    </View>
  );
}

/** 키트 카드·입력칸 색 (card-product·input-field 그림에서 뽑음) */
export const kitColor = {
  outline: '#2B1D14',
  selected: '#D9622A',
  fill: '#F6E3B8',
  light: '#FFF3D6',
  line: '#E3C48F',
  base: '#C9A46A',
} as const;

/**
 * 키트 그림과 같은 모양의 도트 판을 네모로 그린다 (그림을 늘리지 않아 크기 자유·이음새 없음).
 * 도트 한 칸 외곽선 + 모서리 한 칸 깎기 + 윗줄(highlight) + 아랫줄(innerShade) + 받침(base: 외곽선·그늘·외곽선 두 칸 더).
 */
export function WirePixelBox({
  outline = kitColor.outline,
  fill = kitColor.fill,
  highlight,
  innerShade,
  base,
  children,
  style,
}: {
  outline?: string;
  fill?: string;
  highlight?: string;
  innerShade?: string;
  /** 받침 그늘 색. 주면 아래에 도트 두 칸(그늘 + 외곽선)이 더 붙는다 (키트 카드·버튼처럼) */
  base?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const u = useWireUnit();
  const d = 2 * u;
  const bottom = base ? d * 3 : d;
  const abs = { position: 'absolute' } as const;
  return (
    <View style={style}>
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: 0, bottom: 0, backgroundColor: outline }} />
      <View pointerEvents="none" style={{ ...abs, left: 0, right: 0, top: d, bottom: d, backgroundColor: outline }} />
      {base ? <View pointerEvents="none" style={{ ...abs, left: d, right: d, bottom: d, height: d, backgroundColor: base }} /> : null}
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: d, bottom, backgroundColor: fill }} />
      {highlight ? <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: d, height: d, backgroundColor: highlight }} /> : null}
      {innerShade ? <View pointerEvents="none" style={{ ...abs, left: d, right: d, bottom, height: d, backgroundColor: innerShade }} /> : null}
      {children}
    </View>
  );
}

/**
 * 키트 상품 카드(card-product 112×132)와 같은 모양을 어떤 크기로든 그린다.
 * 위 = 그림 칸(연한 테두리 + 밝은 크림), 아래 = 이름 칸. selected 면 키트 선택 카드처럼 주황 외곽선.
 */
export function KitCard({
  width,
  height,
  selected = false,
  picture,
  name,
}: {
  width: number;
  height: number;
  selected?: boolean;
  picture: ReactNode;
  name: ReactNode;
}) {
  const u = useWireUnit();
  const d = 2 * u;
  // 그림 비율: 카드 그림에서 그림 칸은 위 8~100px, 이름 칸은 104~122px (132 높이 기준)
  const k = height / 132;
  return (
    <WirePixelBox
      outline={selected ? kitColor.selected : kitColor.outline}
      highlight={kitColor.light}
      innerShade={kitColor.line}
      base={kitColor.base}
      style={{ width, height }}>
      <View
        style={{
          position: 'absolute',
          left: d * 4,
          right: d * 4,
          top: d * 4,
          height: 92 * k - d * 4,
          borderWidth: d,
          borderColor: kitColor.line,
          backgroundColor: kitColor.light,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}>
        {picture}
      </View>
      <View style={{ position: 'absolute', left: d * 2, right: d * 2, top: 100 * k, height: 22 * k, justifyContent: 'center' }}>{name}</View>
    </WirePixelBox>
  );
}

/** 말풍선 색 — 홈 HUD(경험치 바)와 같은 회갈색 테두리·베이지 계열이라 섬 위에서 튀지 않는다 */
export const bubbleColor = {
  outline: '#8E7958',
  fill: '#F4EAD2',
  highlight: '#FBF5E6',
  shade: '#DCCAA4',
} as const;

/**
 * 말풍선·안내 카드용 얇은 판. 도트 한 칸 두께의 부드러운 테두리 + 모서리 한 칸 깎기 + 아래 한 칸 그늘.
 * 그림을 늘리지 않고 네모 몇 개로 그려서 이음새가 없다. (두꺼운 나무 판 WireBox 는 진짜 창에만)
 */
export function WireBubble({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const u = useWireUnit();
  const d = 2 * u; // 도트 한 칸
  const abs = { position: 'absolute' } as const;
  return (
    <View style={style}>
      {/* 테두리: 모서리 한 칸을 깎은 모양 (가로로 긴 판 + 세로로 긴 판) */}
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: 0, bottom: 0, backgroundColor: bubbleColor.outline }} />
      <View pointerEvents="none" style={{ ...abs, left: 0, right: 0, top: d, bottom: d, backgroundColor: bubbleColor.outline }} />
      {/* 바탕 */}
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: d, bottom: d, backgroundColor: bubbleColor.fill }} />
      {/* 윗줄 밝게 · 아랫줄 그늘 (한 칸씩) */}
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: d, height: d, backgroundColor: bubbleColor.highlight }} />
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, bottom: d, height: d, backgroundColor: bubbleColor.shade }} />
      {children}
    </View>
  );
}

/** 말풍선 안 버튼 색 — 검은 외곽선 대신 진초록으로 낮춰 말풍선·섬과 어울리게 */
const softGreen = { outline: '#3F7A35', fill: '#5BB04A', highlight: '#8ED066', shade: '#47933C', text: '#FFFFFF' } as const;

/**
 * 말풍선 안에 넣는 부드러운 초록 버튼. 키트 초록 버튼과 같은 색인데 외곽선을 진초록 한 칸으로 낮췄다.
 * 그림을 늘리지 않고 도트 네모로 그린다 (모서리 한 칸 깎기 + 윗줄 밝게 + 아랫줄 그늘).
 */
export function WireSoftButton({ label, disabled = false, onPress }: { label: string; disabled?: boolean; onPress?: () => void }) {
  const u = useWireUnit();
  const d = 2 * u;
  const abs = { position: 'absolute' } as const;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        playButtonSound(label);
        onPress?.();
      }}
      style={({ pressed }) => ({
        alignSelf: 'center',
        minWidth: 72 * u,
        height: 26 * u,
        paddingHorizontal: 12 * u,
        justifyContent: 'center',
        opacity: disabled ? 0.55 : 1,
        transform: [{ translateY: pressed && !disabled ? d / 2 : 0 }],
      })}>
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: 0, bottom: 0, backgroundColor: softGreen.outline }} />
      <View pointerEvents="none" style={{ ...abs, left: 0, right: 0, top: d, bottom: d, backgroundColor: softGreen.outline }} />
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: d, bottom: d, backgroundColor: softGreen.fill }} />
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, top: d, height: d, backgroundColor: softGreen.highlight }} />
      <View pointerEvents="none" style={{ ...abs, left: d, right: d, bottom: d, height: d, backgroundColor: softGreen.shade }} />
      <View style={{ paddingBottom: d / 2 }}>
        <GalmuriText size={11} center color={softGreen.text} style={{ fontFamily: galmuri.bold }}>
          {label}
        </GalmuriText>
      </View>
    </Pressable>
  );
}

type WireButtonSize = 'small' | 'hug' | 'wide' | 'stretch';

const BUTTON_SIZES: Record<WireButtonSize, { minWidth: number; height: number; text: number }> = {
  small: { minWidth: 72, height: 28, text: 11 },
  hug: { minWidth: 144, height: 36, text: 13 },
  wide: { minWidth: 240, height: 40, text: 15 },
  stretch: { minWidth: 0, height: 36, text: 13 },
};

/** 와이어프레임 글자 버튼 (초록 btn-text-primary · 베이지 btn-text-secondary/small) */
export function WireButton({
  label,
  tone = 'green',
  size = 'hug',
  disabled = false,
  onPress,
  style,
  text,
}: {
  label: string;
  tone?: 'green' | 'beige';
  size?: WireButtonSize;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  /** 와이어프레임에서 글자 크기·글꼴을 따로 정한 버튼 (예: 걷기 보상 '확인했수다' = Galmuri9 20) */
  text?: { size: number; family: string };
}) {
  const u = useWireUnit();
  const [width, setWidth] = useState(0);
  const spec = BUTTON_SIZES[size];
  const height = spec.height * u;
  const small = size === 'small';
  const source = tone === 'green' ? uiWire.btnTextPrimary : small ? uiWire.btnTextSmall : uiWire.btnTextSecondary;
  const art = small && tone === 'beige' ? { width: 108, height: 28 } : { width: 144, height: 36 };
  const slices = tone === 'green' ? wireSlices.btnTextPrimary : small ? wireSlices.btnTextSmall : wireSlices.btnTextSecondary;
  const color = tone === 'green' ? wireColor.white : wireColor.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        // 색(베이지)이 아니라 글자로 정한다: 이름 고르기 칩처럼 베이지여도 고르는 버튼은 클릭 소리
        playButtonSound(label);
        onPress?.();
      }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={({ pressed }) => [
        {
          alignSelf: size === 'stretch' ? 'stretch' : 'center',
          minWidth: spec.minWidth * u,
          height,
          paddingHorizontal: 14 * u,
          justifyContent: 'center',
          // 버튼 크기를 재기 전엔 숨김 (글자만 먼저 보였다가 버튼 판이 뒤늦게 그려지는 깜빡임 방지)
          opacity: width > 0 ? (disabled ? 0.5 : pressed ? 0.8 : 1) : 0,
          transform: [{ translateY: pressed && !disabled ? u * 2 : 0 }],
        },
        style,
      ]}>
      {width > 0 ? (
        <NineSliceImage
          source={source}
          art={art}
          inset={12}
          slices={slices}
          unit={u}
          width={width}
          height={height}
          style={{ position: 'absolute', left: 0, top: 0 }}
        />
      ) : null}
      <View style={{ paddingBottom: 3 * u }}>
        <GalmuriText size={text?.size ?? spec.text} center color={color} style={{ fontFamily: text?.family ?? galmuri.bold }}>
          {label}
        </GalmuriText>
      </View>
    </Pressable>
  );
}

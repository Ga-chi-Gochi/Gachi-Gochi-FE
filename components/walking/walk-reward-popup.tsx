import { Image } from 'expo-image';
import { type ReactNode, useEffect } from 'react';
import { View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { WireBox, WireButton, WirePixelBox } from '@/components/gachi-ui/wire-kit';
import { walkPixelImage } from '@/components/walking/walk-assets';
import { WalkFireworks } from '@/components/walking/walk-fireworks';
import { WalkText } from '@/components/walking/walk-text';
import { galmuri } from '@/constants/gachi-ui';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { playSound } from '@/lib/sound';

type WalkRewardPopupProps = {
  coins: number;
  xp: number;
  steps: number;
  onConfirm: () => void;
};

/**
 * 와이어프레임 '걷기 보상 창'(피그마 3:2742) 치수. 판 328×300 · 제목 위 30 · 카드 위 69 · 카드 112×144 사이 38 · 버튼 위 237.
 * 글자: 제목 Galmuri7 20 검정 · '+5 XP' Galmuri7 32(자간 −3.2) · 카드 '귤 10개' Galmuri9 18 · 걸음 Galmuri9 14 (#4D352D) · 버튼 Galmuri9 20.
 */
const POPUP = {
  width: 328,
  top: 221,
  side: 16,
  padTop: 30,
  padSide: 33,
  padBottom: 27,
  title: 28,
  titleGap: 11,
  cardGap: 38,
  buttonGap: 24,
};
const CARD = { width: 112, height: 144, line: 96 };
/** 카드 안 자리 (와이어프레임 카드 그림 walk-reward-claimed 에서 잼): 귤 위 6 · 'XP' 글자 위 34 · '귤 N개' 위 72 · 줄 98 · 걸음 글자 위 108 */
const WIRE_CARD = { art: 6, xp: 34, label: 72, line: 98, steps: 108, lineInset: 10 };
const WIRE_INK = '#4D352D';
/**
 * 카드 그림(walk-reward-claimed.png)의 귤 + 동그란 체크를 고치지 않고 그 자리만 잘라 둔 그림 (바탕 베이지만 투명).
 * 카드 112×144 기준 (30, 6)에 76×62. 귤·체크 모양은 이 카드 그림에만 있어서 따로 그리지 않고 그대로 놓는다.
 */
const CLAIMED_ART = { source: require('@/assets/ui/walking/walk-reward-claimed-art.png'), x: 30, y: 6, w: 76, h: 62 };
/** 걷기 보상 카드 색 (와이어프레임 카드 그림에서 뽑음) */
const CARD_COLOR = { outline: '#000000', fill: '#D9C39B', light: '#F2E9C7', line: '#8E7958', base: '#756348', ink: '#503E2C' } as const;

/**
 * 와이어프레임 최신판 걷기 보상 창: 나무 판 · 카드 두 장 · '확인했수다'.
 * 크기는 디자인 배율(scale) 그대로이고 화면보다 넓어지지 않는다.
 * 판·카드·버튼은 늘려도 깨지지 않는 도트 상자 부품으로 그린다 (예전 고정 그림은 배율에 따라 넘치거나 글자가 잘렸다).
 */
export function WalkRewardPopup({ coins, xp, steps, onConfirm }: WalkRewardPopupProps) {
  const { scale, width: screenWidth, height: screenHeight } = useResponsive();
  const stepsLabel = `${steps} 걸음`;
  const panelWidth = Math.min(scale(POPUP.width), screenWidth - scale(POPUP.side) * 2);
  const inner = panelWidth - scale(POPUP.padSide) * 2;
  const cardWidth = Math.min(scale(CARD.width), (inner - scale(POPUP.cardGap)) / 2);
  /** 카드 그림 1px 이 화면에서 몇 pt 인지 */
  const cardK = cardWidth / CARD.width;

  useEffect(() => {
    playSound('reward-coin');
  }, []);

  return (
    <View
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex: 60,
        backgroundColor: 'rgba(24,16,10,0.45)',
        alignItems: 'center',
        paddingTop: Math.max(scale(60), screenHeight * (POPUP.top / 852)),
      }}>
      {/* 보상을 받을 때마다 창 뒤로 폭죽 */}
      <WalkFireworks />
      <WireBox
        style={{
          width: panelWidth,
          paddingHorizontal: scale(POPUP.padSide),
          paddingTop: scale(POPUP.padTop),
          paddingBottom: scale(POPUP.padBottom),
          alignItems: 'center',
        }}>
        <View style={{ height: scale(POPUP.title), justifyContent: 'center' }}>
          <GalmuriText size={20} center color="#000000" numberOfLines={1} style={{ fontFamily: galmuri.size7 }}>
            고생했수다! 보상 드리쿠다
          </GalmuriText>
        </View>
        <View
          style={{ flexDirection: 'row', justifyContent: 'center', gap: scale(POPUP.cardGap), marginTop: scale(POPUP.titleGap) }}>
          <WalkRewardCard
            wireframe
            artTop={CLAIMED_ART.y}
            artLeft={CLAIMED_ART.x}
            width={cardWidth}
            label={`귤 ${coins}개`}
            stepsLabel={stepsLabel}>
            <Image
              source={CLAIMED_ART.source}
              style={{ width: CLAIMED_ART.w * cardK, height: CLAIMED_ART.h * cardK, ...walkPixelImage }}
              contentFit="fill"
            />
          </WalkRewardCard>
          <WalkRewardCard wireframe artTop={WIRE_CARD.xp} width={cardWidth} stepsLabel={stepsLabel}>
            <GalmuriText
              size={32}
              center
              color={WIRE_INK}
              numberOfLines={1}
              style={{ fontFamily: galmuri.size7, letterSpacing: -scale(3.2) }}>
              {`+${xp} XP`}
            </GalmuriText>
          </WalkRewardCard>
        </View>
        <WireButton
          label="확인했수다"
          onPress={onConfirm}
          text={{ size: 20, family: galmuri.size9 }}
          style={{ marginTop: scale(POPUP.buttonGap) }}
        />
      </WireBox>
    </View>
  );
}

/**
 * 보상 카드 한 장 (와이어프레임 카드 모양을 도트 상자로). 위칸에 그림·글자, 줄 밑에 걸음 수.
 * wireframe = 걷기 보상 창: 와이어프레임 카드 그림의 자리·글자 크기 그대로 (WIRE_CARD). 아니면 예전 배치(봉그깅 보상 창).
 */
export function WalkRewardCard({
  children,
  label,
  stepsLabel,
  width,
  wireframe = false,
  artTop = WIRE_CARD.art,
  artLeft,
}: {
  children: ReactNode;
  label?: string;
  stepsLabel: string;
  width?: number;
  wireframe?: boolean;
  /** wireframe 일 때 위칸 그림·글자의 위쪽 (카드 112×144 기준) */
  artTop?: number;
  /** wireframe 일 때 위칸 그림의 왼쪽 (없으면 가운데) */
  artLeft?: number;
}) {
  const { scale } = useResponsive();
  const d = useWireUnit() * 2;
  const cardWidth = width ?? scale(CARD.width);
  const cardHeight = cardWidth * (CARD.height / CARD.width);
  const lineTop = cardHeight * (CARD.line / CARD.height);
  const k = cardWidth / CARD.width;

  if (wireframe) {
    const at = (top: number) => ({ position: 'absolute', left: 0, right: 0, top: top * k, alignItems: 'center' }) as const;
    return (
      <WirePixelBox
        outline={CARD_COLOR.outline}
        fill={CARD_COLOR.fill}
        highlight={CARD_COLOR.light}
        base={CARD_COLOR.base}
        style={{ width: cardWidth, height: cardHeight }}>
        <View
          style={
            artLeft == null ? at(artTop) : { position: 'absolute', left: artLeft * k, top: artTop * k, alignItems: 'flex-start' }
          }>
          {children}
        </View>
        {label ? (
          <View style={at(WIRE_CARD.label)}>
            <GalmuriText size={18} center color={WIRE_INK} numberOfLines={1} style={{ fontFamily: galmuri.size9 }}>
              {label}
            </GalmuriText>
          </View>
        ) : null}
        <View
          style={{
            position: 'absolute',
            left: WIRE_CARD.lineInset * k,
            right: WIRE_CARD.lineInset * k,
            top: WIRE_CARD.line * k,
            height: d,
            backgroundColor: CARD_COLOR.line,
          }}
        />
        <View style={at(WIRE_CARD.steps)}>
          <GalmuriText size={14} center color={WIRE_INK} numberOfLines={1} style={{ fontFamily: galmuri.size9 }}>
            {stepsLabel}
          </GalmuriText>
        </View>
      </WirePixelBox>
    );
  }

  return (
    <WirePixelBox
      outline={CARD_COLOR.outline}
      fill={CARD_COLOR.fill}
      highlight={CARD_COLOR.light}
      base={CARD_COLOR.base}
      style={{ width: cardWidth, height: cardHeight }}>
      <View style={{ height: lineTop, alignItems: 'center', justifyContent: 'center', gap: scale(4), paddingTop: scale(4), paddingHorizontal: scale(4) }}>
        {children}
        {label ? (
          <WalkText size={13} regular center color={CARD_COLOR.ink} numberOfLines={1}>
            {label}
          </WalkText>
        ) : null}
      </View>
      {/* 줄 (카드 그림의 가로줄) */}
      <View style={{ position: 'absolute', left: d * 3, right: d * 3, top: lineTop - d, height: d, backgroundColor: CARD_COLOR.line }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: lineTop, bottom: d * 3, alignItems: 'center', justifyContent: 'center' }}>
        <WalkText size={12} regular center color={CARD_COLOR.ink} numberOfLines={1}>
          {stepsLabel}
        </WalkText>
      </View>
    </WirePixelBox>
  );
}

import { Image } from 'expo-image';
import { type ReactNode, useEffect } from 'react';
import { View } from 'react-native';

import { WireBox, WireButton, WirePixelBox } from '@/components/gachi-ui/wire-kit';
import { snapArt, walkArt, walkPixelImage, walkUi } from '@/components/walking/walk-assets';
import { WalkFireworks } from '@/components/walking/walk-fireworks';
import { WalkText } from '@/components/walking/walk-text';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { playSound } from '@/lib/sound';

type WalkRewardPopupProps = {
  coins: number;
  xp: number;
  steps: number;
  onConfirm: () => void;
  /** 오늘 목표(10,000걸음)를 채운 보상: 같은 와이어프레임 창 뒤로 폭죽만 터뜨린다 */
  celebrate?: boolean;
};

const POPUP = { width: 328, top: 221, side: 16, cardGap: 26 };
const CARD = { width: 112, height: 144, line: 96 };
/** 걷기 보상 카드 색 (와이어프레임 카드 그림에서 뽑음) */
const CARD_COLOR = { outline: '#000000', fill: '#D9C39B', light: '#F2E9C7', line: '#8E7958', base: '#756348', ink: '#503E2C' } as const;

/**
 * 와이어프레임 최신판 걷기 보상 창: 나무 판 · 카드 두 장 · '확인했수다'.
 * 크기는 디자인 배율(scale) 그대로이고 화면보다 넓어지지 않는다.
 * 판·카드·버튼은 늘려도 깨지지 않는 도트 상자 부품으로 그린다 (예전 고정 그림은 배율에 따라 넘치거나 글자가 잘렸다).
 */
export function WalkRewardPopup({ coins, xp, steps, onConfirm, celebrate = false }: WalkRewardPopupProps) {
  const { scale, width: screenWidth, height: screenHeight } = useResponsive();
  const fruit = snapArt(scale(42), walkArt.tangerine);
  const check = snapArt(scale(17), walkArt.check);
  const stepsLabel = `${steps} 걸음`;
  const panelWidth = Math.min(scale(POPUP.width), screenWidth - scale(POPUP.side) * 2);
  const inner = panelWidth - scale(26) * 2;
  const cardWidth = Math.min(scale(CARD.width), (inner - scale(POPUP.cardGap)) / 2);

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
      {celebrate ? <WalkFireworks /> : null}
      <WireBox style={{ width: panelWidth, paddingHorizontal: scale(26), paddingTop: scale(26), paddingBottom: scale(30), alignItems: 'center', gap: scale(16) }}>
        <WalkText size={17} center>
          고생했수다! 보상 드리쿠다
        </WalkText>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: scale(POPUP.cardGap) }}>
          <WalkRewardCard width={cardWidth} label={`귤 ${coins}개`} stepsLabel={stepsLabel}>
            <View style={{ width: fruit, height: fruit }}>
              <Image source={walkUi.tangerine} style={{ width: fruit, height: fruit, ...walkPixelImage }} contentFit="fill" />
              <Image source={walkUi.check} style={{ position: 'absolute', right: -check / 2, bottom: 0, width: check, height: check, ...walkPixelImage }} contentFit="fill" />
            </View>
          </WalkRewardCard>
          <WalkRewardCard width={cardWidth} stepsLabel={stepsLabel}>
            <WalkText size={22} regular center numberOfLines={1}>
              +{xp} XP
            </WalkText>
          </WalkRewardCard>
        </View>
        <WireButton label="확인했수다" onPress={onConfirm} />
      </WireBox>
    </View>
  );
}

/** 보상 카드 한 장 (와이어프레임 카드 모양을 도트 상자로). 위칸에 그림·글자, 줄 밑에 걸음 수 */
export function WalkRewardCard({ children, label, stepsLabel, width }: { children: ReactNode; label?: string; stepsLabel: string; width?: number }) {
  const { scale } = useResponsive();
  const d = useWireUnit() * 2;
  const cardWidth = width ?? scale(CARD.width);
  const cardHeight = cardWidth * (CARD.height / CARD.width);
  const lineTop = cardHeight * (CARD.line / CARD.height);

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

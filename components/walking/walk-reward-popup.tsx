import { Image } from 'expo-image';
import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { snapArt, walkArt, walkColor, walkPixelImage, walkUi } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';

type WalkRewardPopupProps = {
  coins: number;
  xp: number;
  steps: number;
  onConfirm: () => void;
};

const POPUP = { width: 328, height: 300, top: 221, cardTop: 69, cardGap: 38, buttonTop: 237 };
const CARD = { width: 112, height: 144, topArea: 92, bottomTop: 96 };
const cardInk = '#503E2C';

/** 와이어프레임 최신판 걷기 보상 창: 도트 팝업 판 328×300, 카드 112×144 두 장, '확인했수다' 도트 버튼 */
export function WalkRewardPopup({ coins, xp, steps, onConfirm }: WalkRewardPopupProps) {
  const { height: screenHeight, scale: rnScale } = useResponsive();
  // 도트 판·버튼이 깨지지 않게 도트 한 칸이 기기 픽셀 정수배가 되는 배율로 그린다
  const u = useWireUnit();
  const scale = (n: number) => n * u;
  const fruit = snapArt(scale(45), walkArt.tangerine);
  const check = snapArt(scale(17), walkArt.check);
  const stepsLabel = `${steps} 걸음`;
  const width = scale(POPUP.width);
  const height = scale(POPUP.height);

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
        paddingTop: Math.max(rnScale(60), screenHeight * (POPUP.top / 852)),
      }}>
      <View style={{ width, height }}>
        <Image source={uiWire.popupPanel} style={{ position: 'absolute', width, height, ...walkPixelImage }} contentFit="fill" />
        <View style={{ position: 'absolute', left: 0, right: 0, top: scale(32), height: scale(24), justifyContent: 'center' }}>
          <WalkText size={17} center>
            고생했수다! 보상 드리쿠다
          </WalkText>
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: scale(POPUP.cardTop), flexDirection: 'row', justifyContent: 'center', gap: scale(POPUP.cardGap) }}>
          <WalkRewardCard label={`귤 ${coins}개`} stepsLabel={stepsLabel}>
            <View style={{ width: fruit, height: fruit }}>
              <Image source={walkUi.tangerine} style={{ width: fruit, height: fruit, ...walkPixelImage }} contentFit="fill" />
              <Image source={walkUi.check} style={{ position: 'absolute', right: -check / 2, bottom: 0, width: check, height: check, ...walkPixelImage }} contentFit="fill" />
            </View>
          </WalkRewardCard>
          <WalkRewardCard stepsLabel={stepsLabel}>
            <WalkText size={26} regular center>
              +{xp} XP
            </WalkText>
          </WalkRewardCard>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="확인했수다"
          onPress={onConfirm}
          style={({ pressed }) => ({ position: 'absolute', top: scale(POPUP.buttonTop), left: (width - scale(144)) / 2, width: scale(144), height: scale(36), opacity: pressed ? 0.8 : 1 })}>
          <Image source={uiWire.btnTextPrimary} style={{ position: 'absolute', width: scale(144), height: scale(36), ...walkPixelImage }} contentFit="fill" />
          <View style={{ flex: 1, justifyContent: 'center', paddingBottom: scale(3) }}>
            <WalkText size={14} center color={walkColor.white}>
              확인했수다
            </WalkText>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

/** 보상 카드 한 장 (와이어프레임 카드 판 112×144). 위칸에 그림·글자, 줄 밑에 걸음 수 */
export function WalkRewardCard({ children, label, stepsLabel }: { children: ReactNode; label?: string; stepsLabel: string }) {
  // 카드 그림은 도트 한 칸이 1px
  const u = useWireUnit(1);
  const scale = (n: number) => n * u;

  return (
    <View style={{ width: scale(CARD.width), height: scale(CARD.height) }}>
      <Image source={uiWire.walkCard} style={{ position: 'absolute', width: scale(CARD.width), height: scale(CARD.height), ...walkPixelImage }} contentFit="fill" />
      <View style={{ height: scale(CARD.topArea), alignItems: 'center', justifyContent: 'center', gap: scale(4), paddingTop: scale(4) }}>
        {children}
        {label ? (
          <WalkText size={14} regular center color={cardInk}>
            {label}
          </WalkText>
        ) : null}
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: scale(CARD.bottomTop), bottom: scale(4), alignItems: 'center', justifyContent: 'center' }}>
        <WalkText size={12} regular center color={cardInk}>
          {stepsLabel}
        </WalkText>
      </View>
    </View>
  );
}

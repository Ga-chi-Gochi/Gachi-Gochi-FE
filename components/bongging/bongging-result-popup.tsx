import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { WireBox, WireButton } from '@/components/gachi-ui/wire-kit';
import { WalkRewardCard } from '@/components/walking/walk-reward-popup';
import { gachiUi } from '@/constants/gachi-ui';
import { uiBongging } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { BONGGING_DAILY_LIMIT } from '@/lib/bongging-daily';
import { playSound } from '@/lib/sound';

const pixelImageStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

/** 와이어프레임(852 높이)에서 토스트 윗변 */
const TOAST_TOP = 268;
const PANEL = { width: 328, height: 300 };
const CARD = { width: 112, height: 144, line: 94 };

export type BonggingResult = { kind: 'reward'; xp: number; count: number } | { kind: 'limit' };

/**
 * 와이어프레임 최신판 D13·D15: 봉그깅 결과를 홈(섬·경험치 바·버튼 그대로) 위에 띄운다.
 * 보상은 토스트 + 도트 팝업 판, 한도는 디자이너 한도 창 그림.
 */
export function BonggingResultPopup({ result, onClose }: { result: BonggingResult; onClose: () => void }) {
  const { scale, height: screenHeight } = useResponsive();
  useEffect(() => {
    playSound(result.kind === 'reward' ? 'reward-cert' : 'bong-limit');
  }, [result.kind]);

  return (
    <View
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex: 80,
        backgroundColor: 'rgba(24,16,10,0.45)',
        alignItems: 'center',
        justifyContent: result.kind === 'limit' ? 'center' : 'flex-start',
        paddingTop: result.kind === 'reward' ? Math.max(scale(80), screenHeight * (TOAST_TOP / 852)) : 0,
      }}>
      {result.kind === 'reward' ? (
        <RewardPanel xp={result.xp} count={result.count} onClose={onClose} />
      ) : (
        <LimitPanel onClose={onClose} />
      )}
    </View>
  );
}

function RewardPanel({ xp, count, onClose }: { xp: number; count: number; onClose: () => void }) {
  const { scale, width: screenWidth } = useResponsive();
  // 크기는 디자인 배율(scale) 그대로, 화면보다 넓어지지 않게. 판·카드·버튼은 늘려도 깨지지 않는 도트 상자 부품
  const width = Math.min(scale(PANEL.width), screenWidth - scale(32));

  return (
    <View style={{ alignItems: 'center', gap: scale(10) }}>
      <Image
        source={uiBongging.toastClean}
        accessibilityLabel="섬 바당이 깨끗해졌수다!"
        style={{ width, height: width * (40 / PANEL.width), ...pixelImageStyle }}
        contentFit="contain"
      />
      <WireBox
        style={{
          width,
          paddingHorizontal: scale(24),
          paddingTop: scale(22),
          paddingBottom: scale(28),
          alignItems: 'center',
          gap: scale(10),
        }}>
        <View
          style={{
            paddingHorizontal: scale(10),
            paddingVertical: scale(3),
            borderRadius: scale(10),
            backgroundColor: gachiUi.beige,
            borderWidth: scale(2),
            borderColor: gachiUi.ink,
          }}>
          <GalmuriText size={11} center>
            {`오늘 봉그깅 ${Math.min(count, BONGGING_DAILY_LIMIT)}/${BONGGING_DAILY_LIMIT}`}
          </GalmuriText>
        </View>
        <GalmuriText size={14} center>
          잘 봉갔수다! 보상 드리쿠다.
        </GalmuriText>
        <WalkRewardCard width={scale(CARD.width)} stepsLabel="경험치">
          <GalmuriText size={22} center numberOfLines={1}>
            {`+${xp} XP`}
          </GalmuriText>
        </WalkRewardCard>
        <WireButton label="확인했수다" onPress={onClose} style={{ marginTop: scale(4) }} />
      </WireBox>
    </View>
  );
}

function LimitPanel({ onClose }: { onClose: () => void }) {
  const { scale, width: screenWidth } = useResponsive();
  // 디자이너 한도 창 그림(352×200) — 화면보다 넓어지지 않게
  const width = Math.min(scale(352), screenWidth - scale(16));
  const height = width * (200 / 352);

  return (
    <View style={{ width, height }}>
      <Image
        source={uiBongging.popupLimit}
        accessibilityLabel="오늘은 여기까지마씸"
        style={{ width, height, ...pixelImageStyle }}
        contentFit="contain"
      />
      {/* 그림에 박힌 '알았수다' 버튼 자리 */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="알았수다"
        onPress={() => {
          playSound('ui-tap');
          onClose();
        }}
        style={{
          position: 'absolute',
          left: width * 0.22,
          right: width * 0.22,
          top: height * 0.7,
          height: height * 0.22,
        }}
      />
    </View>
  );
}

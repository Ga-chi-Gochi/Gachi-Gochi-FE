import { Image } from 'expo-image';
import { Platform, Pressable, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { gachiUi, galmuri } from '@/constants/gachi-ui';
import { uiBongging, uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { BONGGING_DAILY_LIMIT } from '@/lib/bongging-daily';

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
      {result.kind === 'reward' ? <RewardPanel xp={result.xp} count={result.count} onClose={onClose} /> : <LimitPanel onClose={onClose} />}
    </View>
  );
}

function RewardPanel({ xp, count, onClose }: { xp: number; count: number; onClose: () => void }) {
  const u = useWireUnit();
  const scale = (n: number) => n * u;
  const width = scale(PANEL.width);
  const height = scale(PANEL.height);

  return (
    <View style={{ alignItems: 'center', gap: scale(10) }}>
      <Image
        source={uiBongging.toastClean}
        accessibilityLabel="섬 바당이 깨끗해졌수다!"
        style={{ width: scale(PANEL.width), height: scale(40), ...pixelImageStyle }}
        contentFit="contain"
      />
      <View style={{ width, height, alignItems: 'center' }}>
        <Image source={uiWire.popupPanel} style={{ position: 'absolute', width, height, ...pixelImageStyle }} contentFit="fill" />
        <View
          style={{
            marginTop: scale(16),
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
        <GalmuriText size={14} center style={{ marginTop: scale(8) }}>
          잘 봉갔수다! 보상 드리쿠다.
        </GalmuriText>
        <View style={{ width: scale(CARD.width), height: scale(CARD.height), marginTop: scale(8) }}>
          <Image
            source={uiWire.walkCard}
            style={{ position: 'absolute', width: scale(CARD.width), height: scale(CARD.height), ...pixelImageStyle }}
            contentFit="fill"
          />
          <View style={{ height: scale(CARD.line), alignItems: 'center', justifyContent: 'center' }}>
            <GalmuriText size={24} center>
              {`+${xp} XP`}
            </GalmuriText>
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: scale(4) }}>
            <GalmuriText size={11} center color="#503E2C">
              경험치
            </GalmuriText>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="확인했수다"
          onPress={onClose}
          style={({ pressed }) => ({ marginTop: scale(16), width: scale(144), height: scale(36), opacity: pressed ? 0.8 : 1 })}>
          <Image source={uiWire.btnTextPrimary} style={{ position: 'absolute', width: scale(144), height: scale(36), ...pixelImageStyle }} contentFit="fill" />
          <View style={{ flex: 1, justifyContent: 'center', paddingBottom: scale(3) }}>
            <GalmuriText size={14} bold center color={gachiUi.white} style={{ fontFamily: galmuri.bold }}>
              확인했수다
            </GalmuriText>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

function LimitPanel({ onClose }: { onClose: () => void }) {
  const u = useWireUnit();
  const scale = (n: number) => n * u;
  const width = scale(352);
  const height = scale(200);

  return (
    <View style={{ width, height }}>
      <Image source={uiBongging.popupLimit} accessibilityLabel="오늘은 여기까지마씸" style={{ width, height, ...pixelImageStyle }} contentFit="contain" />
      {/* 그림에 박힌 '알았수다' 버튼 자리 */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="알았수다"
        onPress={onClose}
        style={{ position: 'absolute', left: width * 0.22, right: width * 0.22, top: height * 0.7, height: height * 0.22 }}
      />
    </View>
  );
}

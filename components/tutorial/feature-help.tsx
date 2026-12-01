import { useEffect } from 'react';
import { BackHandler, Pressable, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { WireBox, WireButton, wireColor } from '@/components/gachi-ui/wire-kit';
import { gachiUi, galmuri } from '@/constants/gachi-ui';
import { getFeatureHelp, type FeatureHelpTopic } from '@/constants/feature-help';
import { pixel } from '@/constants/pixel-theme';
import { useResponsive } from '@/hooks/use-responsive';
import { playSound } from '@/lib/sound';

export type { FeatureHelpTopic };

/**
 * 공통 물음표 버튼.
 * 클릭 동작은 화면에서 onPress 로 연결하고, 설명 UI 는 FeatureHelpOverlay 로 따로 띄운다.
 * size 는 터치/배치용 칸. 실제 원은 더 작게 그려 홈 아이콘 열과도 맞춘다.
 */
export function FeatureHelpButton({ onPress, size = 42 }: { onPress: () => void; size?: number }) {
  const { scale } = useResponsive();
  const box = scale(size);
  const mark = scale(Math.max(22, Math.round(size * 0.64)));
  const stroke = Math.max(2, scale(2));
  const glyph = Math.max(11, Math.round(size * 0.28));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="도움말"
      onPress={() => {
        playSound('ui-tap');
        onPress();
      }}
      hitSlop={8}
      style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
      {({ pressed }) => (
        <View
          style={{
            width: mark,
            height: mark,
            borderRadius: mark / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? pixel.sand : pixel.panel,
            borderWidth: stroke,
            borderColor: pixel.ink,
            opacity: pressed ? 0.92 : 1,
          }}>
          <GalmuriText size={glyph} color={pixel.ink} center style={{ fontFamily: galmuri.bold }}>
            ?
          </GalmuriText>
        </View>
      )}
    </Pressable>
  );
}

/**
 * 기능 도움말 모달. topic 에 맞는 설명을 중앙에 띄운다.
 * 버튼을 누른 화면에서 open 상태를 관리한 뒤, 열려 있을 때만 렌더한다.
 */
export function FeatureHelpOverlay({
  topic,
  onClose,
  zIndex = 60,
}: {
  topic: FeatureHelpTopic;
  onClose: () => void;
  zIndex?: number;
}) {
  const { scale } = useResponsive();
  const help = getFeatureHelp(topic);

  // 안드로이드 뒤로가기는 앱을 닫지 않고 도움말만 닫는다
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        zIndex,
        justifyContent: 'center',
        paddingHorizontal: scale(20),
      }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="도움말 닫기"
        onPress={() => {
          playSound('ui-back');
          onClose();
        }}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: pixel.dim }}
      />
      <View style={{ width: '100%', maxWidth: scale(360), alignSelf: 'center' }}>
        <WireBox
          style={{ paddingHorizontal: scale(26), paddingTop: scale(24), paddingBottom: scale(26), gap: scale(14) }}>
          <GalmuriText size={16} bold center style={{ fontFamily: galmuri.bold }}>
            {help.title}
          </GalmuriText>
          <View style={{ gap: scale(10) }}>
            {help.lines.map((line, index) => (
              <View key={line} style={{ flexDirection: 'row', alignItems: 'center', gap: scale(10) }}>
                <View
                  style={{
                    width: scale(24),
                    height: scale(24),
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: gachiUi.green,
                    borderWidth: scale(2),
                    borderColor: wireColor.outline,
                  }}>
                  <GalmuriText size={11} color={wireColor.white} style={{ fontFamily: galmuri.bold }}>
                    {String(index + 1)}
                  </GalmuriText>
                </View>
                <View style={{ flex: 1 }}>
                  <GalmuriText size={12}>{line}</GalmuriText>
                </View>
              </View>
            ))}
          </View>
          <WireButton label="알겐마씨" size="stretch" onPress={onClose} />
        </WireBox>
      </View>
    </View>
  );
}

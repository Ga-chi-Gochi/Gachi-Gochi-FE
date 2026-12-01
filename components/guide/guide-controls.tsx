import { type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { GachiButton } from '@/components/gachi-ui/gachi-button';
import { bubbleColor, WireBox, WireBubble, WireButton, wireColor } from '@/components/gachi-ui/wire-kit';
import { gachiUi } from '@/constants/gachi-ui';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';

/** 가이드 글자 색. dark 는 밝은 배경 위, light 는 어두운 어둡힘 위 */
export type GuideTone = 'dark' | 'light';

const FRAME_MAX = 420;

/** 넓은 화면에서도 내용이 휴대폰 폭으로 모이게 한다 */
export function GuideFrame({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { scale } = useResponsive();
  return <View style={[{ width: '100%', maxWidth: scale(FRAME_MAX), alignSelf: 'center' }, style]}>{children}</View>;
}

/** 로그인과 같은 크림 배경. 위쪽만 살짝 진한 베이지 */
export function GuideBackdrop() {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: gachiUi.cream }}>
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          left: 0,
          height: '42%',
          backgroundColor: gachiUi.beige,
          opacity: 0.35,
        }}
      />
    </View>
  );
}

/** 건너뛰기(닫기)와 진행 표시. 모든 장 위에 한 번만 놓는다 */
export function GuideHeader({
  index,
  total,
  tone,
  closeLabel,
  onClose,
}: {
  index: number;
  total: number;
  tone: GuideTone;
  closeLabel: string;
  onClose: () => void;
}) {
  const { scale } = useResponsive();
  const u = useWireUnit();
  const color = tone === 'light' ? gachiUi.white : wireColor.outline;
  const rest = tone === 'light' ? 'rgba(255,253,248,0.45)' : 'rgba(43,29,20,0.25)';
  return (
    <GuideFrame style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: scale(20) }}>
      <WireButton label={closeLabel} tone="beige" size="small" onPress={onClose} />
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="가이드 진행"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        aria-valuetext={`${total}장 중 ${index + 1}장`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4 * u }}>
        {Array.from({ length: total }, (_, page) => {
          const active = page === index;
          // 도트 칸처럼 네모난 진행 표시 (지금 장만 길고 초록)
          return (
            <View
              key={page}
              style={{
                width: (active ? 20 : 8) * u,
                height: 8 * u,
                backgroundColor: active ? gachiUi.green : rest,
                borderWidth: active ? 2 * u : 0,
                borderColor: color,
              }}
            />
          );
        })}
      </View>
    </GuideFrame>
  );
}

/** 도트 무대. 알과 귤새가 모래 위에 서 있는 네모 프레임 */
export function GuideStage({ size, children }: { size: number; children: ReactNode }) {
  const u = useWireUnit();
  // 판 테두리(나무) 안쪽에 크림 바탕 + 아래 모래. 판 그림의 안쪽 여백은 12px
  const pad = 12 * u;
  const sand = size * 0.3;
  return (
    <WireBox style={{ width: size, height: size }}>
      <View style={{ position: 'absolute', left: pad, right: pad, bottom: pad, height: sand - pad, backgroundColor: '#E3C48F', borderTopWidth: 2 * u, borderColor: wireColor.outline }} />
      <View style={{ position: 'absolute', right: 0, bottom: sand - 8 * u, left: 0, alignItems: 'center' }}>{children}</View>
    </WireBox>
  );
}

/** 이름 추천 칩. 선택은 색과 함께 글자 색·상태로도 알린다 */
export function GuideChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <View accessibilityState={{ selected }}>
      <WireButton label={label} tone={selected ? 'green' : 'beige'} size="small" onPress={onPress} />
    </View>
  );
}

/** 말풍선 꼬리. 말풍선과 같은 부드러운 테두리·그늘 색으로 줄어드는 계단식 */
function GuideTail({ inset }: { inset?: number }) {
  const u = useWireUnit();
  const unit = 2 * u;
  const inner = [4, 2];
  const placement =
    inset === undefined
      ? ({ alignSelf: 'center' } as const)
      : ({ alignSelf: 'flex-end', marginRight: Math.max(unit, inset - unit * 3) } as const);
  return (
    <View pointerEvents="none" style={{ ...placement, alignItems: 'center', marginTop: -unit }}>
      {inner.map((steps) => (
        <View key={steps} style={{ width: steps * unit + unit * 2, height: unit, backgroundColor: bubbleColor.outline, alignItems: 'center' }}>
          <View style={{ width: steps * unit, height: unit, backgroundColor: steps === 4 ? bubbleColor.shade : bubbleColor.fill }} />
        </View>
      ))}
      <View style={{ width: unit * 2, height: unit, backgroundColor: bubbleColor.outline }} />
    </View>
  );
}

/** 섬을 가리키는 안내 말풍선 (키트 얇은 판). 아래 꼬리가 가리키는 곳이 구멍 */
export function GuideSpeech({
  children,
  tailInset,
  compact = false,
  tail = true,
}: {
  children: ReactNode;
  tailInset?: number;
  compact?: boolean;
  /** false 면 꼬리 없이 카드만 그린다(가리킬 곳이 없을 때) */
  tail?: boolean;
}) {
  const u = useWireUnit();
  return (
    <View>
      <WireBubble
        style={{
          paddingHorizontal: (compact ? 12 : 18) * u,
          paddingTop: (compact ? 10 : 16) * u,
          paddingBottom: (compact ? 12 : 18) * u,
          gap: (compact ? 8 : 12) * u,
        }}>
        {children}
      </WireBubble>
      {tail ? <GuideTail inset={tailInset} /> : null}
    </View>
  );
}

/** 왼쪽은 물러나는 선택, 오른쪽은 주 선택 */
export function GuideChoices({
  left,
  right,
  onLeft,
  onRight,
}: {
  left: string;
  right: string;
  onLeft: () => void;
  onRight: () => void;
  /** 호환용. GachiButton 은 large 구분 없이 wide/hug 만 쓴다 */
  large?: boolean;
}) {
  const { scale } = useResponsive();
  return (
    <View style={{ flexDirection: 'row', gap: scale(10), justifyContent: 'center' }}>
      <GachiButton label={left} tone="beige" onPress={onLeft} />
      <GachiButton label={right} tone="green" onPress={onRight} />
    </View>
  );
}

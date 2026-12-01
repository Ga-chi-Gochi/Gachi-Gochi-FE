import { Image } from 'expo-image';
import { View } from 'react-native';

import { walkColor, walkPixelImage } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { WALKING_GOAL } from '@/constants/walking-reward';
import { uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';

export const WALK_BOARD = { width: 254, height: 152 };

/** 판 안 글자 자리 (판 위 끝에서, pt) */
const ROW = { statsTop: 14, statsHeight: 22, numberTop: 46, numberHeight: 50 };
const STATS_COLOR = '#503E2C';
const SIDE_PADDING = 14;
const GLYPH_WIDTH = 0.64;
const GOAL_SIZE = 18;
const NUMBER_MAX = 46;
const NUMBER_MIN = 32;

export function useWalkBoardSize() {
  // 판 그림은 도트 한 칸이 1px — 기기 픽셀 정수배로 맞춰 깨지지 않게
  const u = useWireUnit(1);
  return { width: WALK_BOARD.width * u, height: WALK_BOARD.height * u };
}

type WalkBoardProps = {
  stepsLabel: string;
  statsLabel: string;
  accessibilityLabel: string;
};

/**
 * 와이어프레임 최신판 걸음 판(254×152, 판자 3줄).
 * 첫 줄에 거리·칼로리, 가운데 줄에 걸음 수 / 목표.
 */
export function WalkBoard({ stepsLabel, statsLabel, accessibilityLabel }: WalkBoardProps) {
  const { scale, factor } = useResponsive();
  const { width, height } = useWalkBoardSize();
  const goalLabel = `/${WALKING_GOAL}`;
  const slashWidth = goalLabel.length * GLYPH_WIDTH * scale(GOAL_SIZE) + scale(2);
  const available = width - scale(SIDE_PADDING) * 2;
  const fitted = (available - slashWidth) / (Math.max(1, stepsLabel.length) * GLYPH_WIDTH * factor);
  const numberSize = Math.max(NUMBER_MIN, Math.min(NUMBER_MAX, Math.floor(fitted)));

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={{ width, height, alignSelf: 'center' }}>
      <Image source={uiWire.walkBoard} style={{ position: 'absolute', width, height, ...walkPixelImage }} contentFit="fill" />
      <View style={{ position: 'absolute', left: 0, right: 0, top: scale(ROW.statsTop), height: scale(ROW.statsHeight), justifyContent: 'center' }}>
        <WalkText size={14} regular center color={STATS_COLOR}>
          {statsLabel}
        </WalkText>
      </View>
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: scale(ROW.numberTop),
          height: scale(ROW.numberHeight),
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'center',
        }}>
        <WalkText size={numberSize} color={walkColor.boardNumber} numberOfLines={1} style={{ lineHeight: scale(ROW.numberHeight) }}>
          {stepsLabel}
        </WalkText>
        <WalkText size={GOAL_SIZE} regular color={walkColor.boardNumber} style={{ marginLeft: scale(2) }}>
          {goalLabel}
        </WalkText>
      </View>
    </View>
  );
}

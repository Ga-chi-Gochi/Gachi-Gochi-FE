import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';

import {
  exploreRewardBubbleHole,
  exploreWestZoneHole,
} from '@/components/island/explore-button-target';
import type { IslandCameraState } from '@/components/island/island-game';
import type { SpotlightHole } from '@/components/guide/guide-spotlight';
import { usePlayState } from '@/components/play-state';
import { TutorialOverlay } from '@/components/tutorial/tutorial-overlay';
import { useTutorial } from '@/components/tutorial/tutorial-provider';
import { useResponsive } from '@/hooks/use-responsive';
import { saveExploreIntroSeen, saveExploreRewardIntroSeen } from '@/lib/explore-intro-state';

export const EXPLORE_TOUR_TOTAL = 8;

const HOME_STEPS = new Set([
  'explore',
  'explore-button',
  'explore-progress',
  'explore-reward',
  'explore-reward-button',
]);

/**
 * 홈: 해금 팝업 → 서쪽 숲 탭 → (모험 보낸 뒤) 진행 중 → 숲 위 말풍선.
 * 코스·캐릭터·보내기 단계는 /explore 화면에서 이어진다.
 */
export function ExploreUnlockTour({
  enabled = true,
  westHole = null,
  rewardBubbleHole = null,
  camera = null,
}: {
  enabled?: boolean;
  /** 카메라 기준 서쪽 육지 구멍. 없으면 화면 비율 대략 위치 */
  westHole?: SpotlightHole | null;
  /** 숲 위 결과 말풍선 실측 구멍 */
  rewardBubbleHole?: SpotlightHole | null;
  camera?: IslandCameraState | null;
}) {
  const { scale } = useResponsive();
  const { width, height } = useWindowDimensions();
  const { hasExploreReward } = usePlayState();
  const { step, scope, goTo, skip } = useTutorial();

  // 진행 중 안내를 보는 동안 모험이 끝나면 보상 안내로 이어간다
  useEffect(() => {
    if (!enabled || scope !== 'explore' || step !== 'explore-progress' || !hasExploreReward) {
      return;
    }
    void saveExploreIntroSeen();
    goTo('explore-reward');
  }, [enabled, goTo, hasExploreReward, scope, step]);

  if (!enabled || scope !== 'explore' || !step || !HOME_STEPS.has(step)) {
    return null;
  }

  const dismissIntro = () => {
    void saveExploreIntroSeen();
    skip();
  };

  const dismissReward = () => {
    void saveExploreRewardIntroSeen();
    skip();
  };

  const finishProgress = () => {
    void saveExploreIntroSeen();
    if (hasExploreReward) {
      goTo('explore-reward');
      return;
    }
    skip();
  };

  if (step === 'explore') {
    return (
      <TutorialOverlay
        key="explore-unlock"
        step={1}
        total={EXPLORE_TOUR_TOTAL}
        title="탐험이 열렸수다!"
        body="서쪽 숲으로 고치 보내그넹 알을 찾을 수 이서. 코스랑 캐릭터 고르민 모험이 시작됨수다."
        placement="center"
        primary={{
          label: '다음',
          onPress: () => goTo('explore-button'),
        }}
        onSkip={dismissIntro}
        zIndex={92}
      />
    );
  }

  const forestHole = westHole ?? exploreWestZoneHole(width, height);

  if (step === 'explore-button') {
    return (
      <TutorialOverlay
        key="explore-button"
        step={2}
        total={EXPLORE_TOUR_TOTAL}
        title="숲을 눌러 봅서"
        body="섬 북서쪽 풀숲 눌러그넹 코스랑 캐릭터 고르는 화면으로 감수다."
        hint="풀숲을 눌러 봅서"
        placement="below"
        align="start"
        hole={() => forestHole}
        onSkip={dismissIntro}
        zIndex={92}
      />
    );
  }

  // 보상이 준비되면 진행 중 안내보다 '돌아왔수다' 가이드를 먼저 띄운다
  if (step === 'explore-progress' && !hasExploreReward) {
    return (
      <TutorialOverlay
        key="explore-progress"
        step={6}
        total={EXPLORE_TOUR_TOTAL}
        title="모험이 진행 중입주"
        body="이번만은 귤새가 힘 좀 썼수다. 풀숲 위 시간 끝나민 금방 돌아왕마씸."
        hint="다음을 눌러 봅서"
        placement="below"
        align="start"
        hole={() => forestHole}
        primary={{
          label: '다음',
          onPress: finishProgress,
        }}
        onSkip={dismissIntro}
        zIndex={92}
      />
    );
  }

  if (step === 'explore-reward' || (step === 'explore-progress' && hasExploreReward)) {
    return (
      <TutorialOverlay
        key="explore-reward"
        step={7}
        total={EXPLORE_TOUR_TOTAL}
        title="고치가 돌아왔수다!"
        body="고치가 숲에서 무언가 찾아왕마씸. 다음 눌러그넹 숲 위 안내에서 받을 수 이서."
        placement="center"
        primary={{
          label: '다음',
          onPress: () => {
            void saveExploreIntroSeen();
            goTo('explore-reward-button');
          },
        }}
        onSkip={dismissReward}
        zIndex={92}
      />
    );
  }

  const bubbleHole =
    rewardBubbleHole ??
    (camera
      ? exploreRewardBubbleHole(scale, camera, width, height)
      : exploreRewardBubbleHole(scale, { zoom: 1, x: 0, y: 0, w: 0, h: 0 }, width, height));

  return (
    <TutorialOverlay
      key="explore-reward-button"
      step={8}
      total={EXPLORE_TOUR_TOTAL}
      title="받아 봅서!"
      body="숲 위 안내의 받아 봅서 눌러그넹 고치가 가져온 걸 확인함수다."
      hint="말풍선의 받아 봅서를 눌러 봅서"
      placement="below"
      align="start"
      hole={() => bubbleHole}
      onSkip={dismissReward}
      zIndex={92}
    />
  );
}

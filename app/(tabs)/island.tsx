import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { BonggingResultPopup, type BonggingResult } from '@/components/bongging/bongging-result-popup';
import type { SpotlightHole } from '@/components/guide/guide-spotlight';
import { exploreWestHoleFromCamera } from '@/components/island/explore-button-target';
import { IslandGame, NO_ASH, type IslandAsh, type IslandCameraState } from '@/components/island/island-game';
import { IslandPlayOverlay } from '@/components/island/island-play-overlay';
import { VolcanoEruptionProvider } from '@/components/island/volcano-eruption';
import { ExploreEggReward } from '@/components/island/explore-egg-reward';
import { GrowthReveal } from '@/components/island/growth-reveal';
import { HomeActivityToggle } from '@/components/island/home-activity-toggle';
import { HomeSheet } from '@/components/island/home-sheet';
import { IslandSideButtons } from '@/components/island/island-side-buttons';
import { ResourceHeader } from '@/components/island/resource-header';
import { ValuePracticePopup } from '@/components/gachi-ui';
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow';
import { PixelButton, PixelText } from '@/components/pixel/pixel-ui';
import { SoundSettingsRows } from '@/components/sound-settings';
import { usePlayState } from '@/components/play-state';
import { ExploreUnlockTour } from '@/components/tutorial/explore-unlock-tour';
import { FeatureHelpOverlay } from '@/components/tutorial/feature-help';
import { TutorialHomeCards } from '@/components/tutorial/tutorial-home-cards';
import { useTutorial } from '@/components/tutorial/tutorial-provider';
import { PET_FEATURE_ENABLED } from '@/constants/creature-interaction';
import { pixel } from '@/constants/pixel-theme';
import { useResponsive } from '@/hooks/use-responsive';
import { readExploreIntroSeen, readExploreRewardIntroSeen } from '@/lib/explore-intro-state';
import { hasSeenOnboarding, readCreatureName } from '@/lib/onboarding-state';
import { playSound } from '@/lib/sound';

/** 프로필에 보여줄 목 닉네임 */
const PROFILE_NAME = '가치';

type SheetState = { kind: 'profile' } | { kind: 'settings' } | { kind: 'tutorial' } | null;

export default function IslandHomeScreen() {
  const { scale } = useResponsive();
  const {
    growthStage,
    zoneUnlockReveal,
    pendingPlaceItemId,
    growthReveal,
    acknowledgeGrowthReveal,
    hasExploreReward,
    exploreEggReveal,
    acknowledgeExploreEggReveal,
    exploreForestUnlocked,
    islandExpandBusy,
    setHomeActive,
  } = usePlayState();

  // 홈에 있을 때만 대기 중인 성장/섬 연출을 재생한다
  useFocusEffect(
    useCallback(() => {
      setHomeActive(true);
      return () => setHomeActive(false);
    }, [setHomeActive]),
  );
  const {
    start: startTutorial,
    startHelp,
    startExploreRewardGuide,
    step: tutorialStep,
    scope: tutorialScope,
    enterScreen,
    skip: skipTutorial,
  } = useTutorial();
  const [soundOn, setSoundOn] = useState(true);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [petOpen, setPetOpen] = useState(false);
  const [camera, setCamera] = useState<IslandCameraState>({ zoom: 1, x: 0, y: 0, w: 0, h: 0 });
  const [ash, setAsh] = useState<IslandAsh>(NO_ASH);
  const [rewardBubbleHole, setRewardBubbleHole] = useState<SpotlightHole | null>(null);
  // 섬 확장 화산재·구름이 걷힌 뒤에만 탐험 해금 안내를 연다
  const ashClear = !ash.block && ash.top <= 0.02 && ash.mid <= 0.02 && ash.bottom <= 0.02;
  const [nickname, setNickname] = useState(PROFILE_NAME);
  const [creatureName, setCreatureName] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  // 메뉴에서 온보딩을 다시 연 경우에만 true. 끝나면 튜토리얼도 다시 보기로 이어진다
  const [guideReplay, setGuideReplay] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [eggNotice, setEggNotice] = useState(false);
  // 섬 게임 시작 작업(그림 읽기 등)이 끝났는지. 온보딩 첫 장면 애니메이션을 그 뒤에 시작한다
  const [islandReady, setIslandReady] = useState(false);
  // 봉그깅 결과(보상·하루 한도)는 홈 위에 띄운다 (와이어프레임 최신판 D13·D15)
  const params = useLocalSearchParams<{ bongging?: string; xp?: string; count?: string }>();
  const bonggingResult: BonggingResult | null =
    params.bongging === 'reward'
      ? { kind: 'reward', xp: Number(params.xp ?? 0), count: Number(params.count ?? 0) }
      : params.bongging === 'limit'
        ? { kind: 'limit' }
        : null;
  const closeBonggingResult = () => router.setParams({ bongging: undefined, xp: undefined, count: undefined });

  // 봉그깅·걷기 튜토리얼은 FAB 펼침 대신 가치 실천 팝업으로 이어진다
  const practiceTourOpen = tutorialStep === 'bongging' || tutorialStep === 'walking';

  const skipPracticeTour = () => {
    setPracticeOpen(false);
    skipTutorial();
  };

  const practiceTour =
    tutorialStep === 'bongging'
      ? {
          kind: 'plogging' as const,
          step: tutorialScope === 'full' ? 2 : 1,
          total: tutorialScope === 'full' ? undefined : 1,
          title: '봉그깅부터 보쿠다',
          body: '쓰레기를 주워그넹 인증하민 경험치를 얻어마씸',
          hint: '봉그깅을 눌러봅서양',
          onSkip: skipPracticeTour,
        }
      : tutorialStep === 'walking'
        ? {
            kind: 'walk' as const,
            step: tutorialScope === 'full' ? 3 : 1,
            total: tutorialScope === 'full' ? undefined : 1,
            title: '이번엔 걷기예요',
            body: '걸은 만큼 귤과 경험치를 받아요',
            hint: '걷기를 눌러 보세요',
            onSkip: skipPracticeTour,
          }
        : null;

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [seen, saved] = await Promise.all([hasSeenOnboarding(), readCreatureName()]);
      if (!alive) {
        return;
      }
      if (saved) {
        setNickname(saved);
        setCreatureName(saved);
      }
      if (!seen) {
        setGuideReplay(false);
        setShowGuide(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 서쪽 숲 해금 후 — 섬 확장 모션·구름이 모두 걷힌 다음에 탐험 안내 1회
  useEffect(() => {
    if (
      !exploreForestUnlocked ||
      islandExpandBusy ||
      !ashClear ||
      zoneUnlockReveal ||
      growthReveal ||
      pendingPlaceItemId ||
      exploreEggReveal ||
      showGuide ||
      tutorialStep != null
    ) {
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      void (async () => {
        if (await readExploreIntroSeen()) {
          return;
        }
        if (!alive) {
          return;
        }
        startHelp('explore');
      })();
    }, 700);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [
    ashClear,
    exploreEggReveal,
    exploreForestUnlocked,
    growthReveal,
    islandExpandBusy,
    pendingPlaceItemId,
    showGuide,
    startHelp,
    tutorialStep,
    zoneUnlockReveal,
  ]);

  // 탐험이 끝나면 '고치가 돌아왔수다' 가이드를 먼저 연다 (숲 위 결과 칩보다 우선)
  useEffect(() => {
    if (
      !hasExploreReward ||
      exploreEggReveal ||
      zoneUnlockReveal ||
      growthReveal ||
      pendingPlaceItemId ||
      showGuide ||
      tutorialStep != null
    ) {
      return;
    }
    let alive = true;
    void (async () => {
      if (await readExploreRewardIntroSeen()) {
        return;
      }
      if (!alive) {
        return;
      }
      startExploreRewardGuide();
    })();
    return () => {
      alive = false;
    };
  }, [
    exploreEggReveal,
    growthReveal,
    hasExploreReward,
    pendingPlaceItemId,
    showGuide,
    startExploreRewardGuide,
    tutorialStep,
    zoneUnlockReveal,
  ]);

  const openPet = () => {
    // 귤새를 누르면 짹 (쓰담쓰담이 꺼져 있어도 반응은 있게)
    playSound('bird-chirp');
    if (!PET_FEATURE_ENABLED || zoneUnlockReveal || pendingPlaceItemId) {
      return;
    }
    setPetOpen(true);
  };

  // 강제 튜토리얼이 돌아가는 동안에는 메뉴에서 또 열지 않는다
  const openTutorialSheet = () => {
    if (tutorialStep) {
      return;
    }
    setSheet({ kind: 'tutorial' });
  };

  const runTutorial = (action: () => void) => {
    setSheet(null);
    action();
  };

  return (
    <VolcanoEruptionProvider>
    <View style={{ flex: 1 }}>
      {/* 섬 그림은 게임(웹뷰)이 그린다. 확대·이동·귤새 탭도 게임이 받는다. */}
      <IslandGame
        forceInitialIsland={showGuide}
        petOpen={petOpen}
        noticeEgg={eggNotice}
        onTapCreature={openPet}
        onCamera={setCamera}
        onAsh={setAsh}
        onReady={() => setIslandReady(true)}
      />
      {/* 온보딩 중에는 HUD를 숨겨 성장 안내 때 섬만 보이게 한다 */}
      {showGuide ? null : (
        <IslandPlayOverlay
          camera={camera}
          ash={ash}
          petOpen={petOpen}
          onClosePet={() => setPetOpen(false)}
          onRewardBubbleHole={setRewardBubbleHole}
        />
      )}
      <View
        pointerEvents={showGuide ? 'none' : 'box-none'}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          opacity: showGuide ? 0 : 1 - ash.top,
        }}>
        <ResourceHeader
          soundOn={soundOn}
          onToggleSound={() => setSoundOn((current) => !current)}
          onProfile={() => setSheet({ kind: 'profile' })}
          onSettings={() => setSheet({ kind: 'settings' })}
          onReplayGuide={() => {
            setGuideReplay(true);
            setShowGuide(true);
          }}
          onReplayTutorial={openTutorialSheet}
          onHelp={() => setHelpOpen(true)}
          onShop={() => router.push('/(tabs)/shop' as Href)}
          onCodex={() => router.push('/collection' as Href)}
        />

        <IslandSideButtons ashBottom={ash.bottom} />
        <HomeActivityToggle tourEnabled={!showGuide} onPracticeRequest={() => setPracticeOpen(true)} />
        <ValuePracticePopup
          open={practiceOpen || practiceTourOpen}
          tour={practiceTour}
          onClose={() => {
            if (practiceTour) {
              return;
            }
            setPracticeOpen(false);
          }}
          onStart={(kind) => {
            setPracticeOpen(false);
            if (practiceTourOpen) {
              enterScreen(kind === 'walk' ? 'walking' : 'bongging');
            }
            router.push((kind === 'walk' ? '/walking' : '/camera') as Href);
          }}
        />

        <HomeSheet
          open={sheet != null}
          title={sheet?.kind === 'profile' ? '프로필' : sheet?.kind === 'tutorial' ? '활동 튜토리얼' : sheet?.kind === 'settings' ? '설정' : ''}
          onClose={() => setSheet(null)}>
          {sheet?.kind === 'profile' ? (
            <View style={{ gap: scale(8) }}>
              <PixelText size={14} weight="500">
                {nickname ? `닉네임 ${nickname}` : '이름 없는 귤새'}
              </PixelText>
              <PixelText size={14} weight="500">
                {`귤새 ${growthStage.label}`}
              </PixelText>
            </View>
          ) : sheet?.kind === 'tutorial' ? (
            <ScrollView style={{ maxHeight: scale(320) }} contentContainerStyle={{ gap: scale(10), paddingBottom: scale(4) }}>
              <PixelText size={14} weight="500">
                다시 보고 싶은 안내를 골라 주세요. 이미 받은 보상은 다시 주지 않아요.
              </PixelText>
              <PixelButton
                label="전체 다시 보기"
                onPress={() => runTutorial(() => startTutorial({ replay: true }))}
              />
              <PixelButton
                tone="ghost"
                label="봉그깅 도움말"
                onPress={() => runTutorial(() => startHelp('bongging'))}
              />
              <PixelButton
                tone="ghost"
                label="걷기 도움말"
                onPress={() => runTutorial(() => startHelp('walking'))}
              />
              {exploreForestUnlocked ? (
                <PixelButton
                  tone="ghost"
                  label="탐험 도움말"
                  onPress={() => runTutorial(() => startHelp('explore'))}
                />
              ) : null}
            </ScrollView>
          ) : sheet?.kind === 'settings' ? (
            <View style={{ gap: scale(10) }}>
              <PixelText size={12} color={pixel.muted}>
                소리
              </PixelText>
              <SoundSettingsRows />
              <PixelText size={12} color={pixel.muted}>
                도움말
              </PixelText>
              <PixelText size={14} weight="500">
                온보딩과 활동 안내를 언제든 다시 볼 수 있어요.
              </PixelText>
              <PixelButton
                tone="ghost"
                label="온보딩 가이드"
                onPress={() => {
                  setSheet(null);
                  setGuideReplay(true);
                  setShowGuide(true);
                }}
              />
              <PixelButton tone="ghost" label="활동 튜토리얼" onPress={() => setSheet({ kind: 'tutorial' })} />
            </View>
          ) : null}
        </HomeSheet>

        {growthReveal ? <GrowthReveal from={growthReveal.from} to={growthReveal.to} onDone={acknowledgeGrowthReveal} /> : null}
        {exploreEggReveal ? (
          <ExploreEggReward
            eggId={exploreEggReveal.eggId}
            eggCount={exploreEggReveal.eggCount}
            isNewType={exploreEggReveal.isNewType}
            onDone={acknowledgeExploreEggReveal}
          />
        ) : null}
        {bonggingResult && !growthReveal ? <BonggingResultPopup result={bonggingResult} onClose={closeBonggingResult} /> : null}
      </View>
      {showGuide ? (
        <OnboardingFlow
          islandReady={islandReady}
          initialName={creatureName}
          onEggNotice={setEggNotice}
          onDone={(name) => {
            if (name) {
              setNickname(name);
              setCreatureName(name);
            }
            const replay = guideReplay;
            setShowGuide(false);
            setGuideReplay(false);
            setEggNotice(false);
            // 처음 온보딩이면 강제 튜토리얼, 메뉴에서 다시 본 뒤에는 다시 보기로 이어진다
            startTutorial({ replay });
          }}
        />
      ) : null}
      <TutorialHomeCards enabled={!showGuide} />
      <ExploreUnlockTour
        enabled={!showGuide}
        westHole={exploreWestHoleFromCamera(camera)}
        rewardBubbleHole={rewardBubbleHole}
        camera={camera}
      />
      {helpOpen && !showGuide ? (
        <FeatureHelpOverlay topic="home" onClose={() => setHelpOpen(false)} zIndex={90} />
      ) : null}
      {ash.block ? (
        // 화산재가 화면을 덮는 동안은 버튼도 못 누르게 막는다 (예전 VolcanoGas 가 맨 위에서 터치를 받던 것과 같다)
        <View
          pointerEvents="auto"
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 80, backgroundColor: 'transparent' }}
        />
      ) : null}
    </View>
    </VolcanoEruptionProvider>
  );
}

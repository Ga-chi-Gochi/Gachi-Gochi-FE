import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetImageButton } from '@/components/gachi-ui/asset-image-button';
import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { KitCard } from '@/components/gachi-ui/wire-kit';
import { GachiButton } from '@/components/gachi-ui/gachi-button';
import type { SpotlightHole } from '@/components/guide/guide-spotlight';
import { ExploreEggReward } from '@/components/island/explore-egg-reward';
import { ExploreWaitingAnim } from '@/components/island/explore-waiting-anim';
import { usePlayState } from '@/components/play-state';
import { StoreHeader } from '@/components/store-header';
import { EXPLORE_TOUR_TOTAL } from '@/components/tutorial/explore-unlock-tour';
import { TutorialOverlay } from '@/components/tutorial/tutorial-overlay';
import { useTutorial } from '@/components/tutorial/tutorial-provider';
import {
  canSendExploreCharacter,
  EXPLORE_CHARACTERS,
  EXPLORE_COURSES,
  exploreCharacterLockReason,
  formatExploreReturnLabel,
  getExploreCharacter,
  exploreTripDurationMs,
  getExploreCourse,
  getExploreGochi,
  ownedExploreCharacterIds,
  type ExploreCharacterId,
  type ExploreCourseId,
} from '@/constants/explore';
import { gachiUi, galmuri } from '@/constants/gachi-ui';
import { EXPLORE_TUTORIAL_EGG_ID } from '@/constants/gochi-eggs';
import { uiButtons, uiCharacter, uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { saveExploreIntroSeen, saveExploreRewardIntroSeen } from '@/lib/explore-intro-state';
import { goIslandHome } from '@/lib/go-island-home';
import { playSound } from '@/lib/sound';

type ViewNode = ComponentRef<typeof View>;

function measureHole(node: ViewNode | null, pad: number): Promise<SpotlightHole | null> {
  return new Promise((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      if (width <= 0 || height <= 0) {
        resolve(null);
        return;
      }
      resolve({
        left: x - pad,
        top: y - pad,
        width: width + pad * 2,
        height: height + pad * 2,
        radius: pad,
      });
    });
  });
}

function leaveExplore() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  goIslandHome();
}

const pixelImageStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;
const ICON_GREEN = '#A8D18D';
const TIP_MINT = '#D8ECCE';
/** 와이어프레임 색 */
const WIRE_INK = '#2B1D14';
const WIRE_SUB = '#786048';
const WIRE_CARD = '#FAEED6';
/** 캐릭터 카드 그림 — 성장 단계 대신 캐릭터 종류의 대표 그림 */
const CHARACTER_ART: Partial<Record<ExploreCharacterId, number>> = {
  young: uiCharacter.young,
  adult: uiCharacter.adult,
};

/** '어린 귤새'·'어른 귤새' → '귤새' (캐릭터 종류 이름) */
function characterKindName(id: ExploreCharacterId, name: string) {
  return id === 'young' || id === 'adult' ? '귤새' : name;
}

/** 와이어프레임 작은 글자 버튼(btn-text-small 108×28) */
function WireSmallButton({
  label,
  disabled = false,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { scale } = useResponsive();
  const u = useWireUnit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        playSound('ui-tap');
        onPress();
      }}
      style={({ pressed }) => ({ width: 108 * u, height: 28 * u, opacity: pressed ? 0.8 : 1 })}>
      <Image
        source={uiWire.btnTextSmall}
        style={{ position: 'absolute', width: 108 * u, height: 28 * u, ...pixelImageStyle }}
        contentFit="fill"
      />
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: scale(2) }}>
        <GalmuriText size={11} center>
          {label}
        </GalmuriText>
      </View>
    </Pressable>
  );
}

type Step = 'course' | 'character';

/**
 * 모험 보내기 — 와프 2페이지
 * 1) 코스 선택  2) 캐릭터 선택 + 보내기
 */
export default function ExploreScreen() {
  const { scale } = useResponsive();
  const insets = useSafeAreaInsets();
  const {
    growthStage,
    exploreForestUnlocked,
    exploreRemaining,
    exploreDailyLimit,
    isExploring,
    hasExploreReward,
    canStartExplore,
    pendingExploreGochiId,
    exploreEggReveal,
    startExplore,
    claimExploreEgg,
    acknowledgeExploreEggReveal,
    syncExplore,
  } = usePlayState();

  const [step, setStep] = useState<Step>('course');
  const [selectedCourseId, setSelectedCourseId] = useState<ExploreCourseId | null>(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState<ExploreCharacterId | null>(null);
  const [sending, setSending] = useState(false);
  const [claiming, setClaiming] = useState(false);
  /** 파견 성공 직후 보상/코스 UI가 깜빡이지 않게 */
  const [suppressStatus, setSuppressStatus] = useState(false);
  const { step: tutorialStep, scope: tutorialScope, goTo: goTutorial, skip: skipTutorial } = useTutorial();
  const courseListRef = useRef<ViewNode>(null);
  const characterRowRef = useRef<ViewNode>(null);
  const sendRef = useRef<ViewNode>(null);
  const claimRef = useRef<ViewNode>(null);
  const [courseHole, setCourseHole] = useState<SpotlightHole | null>(null);
  const [characterHole, setCharacterHole] = useState<SpotlightHole | null>(null);
  const [sendHole, setSendHole] = useState<SpotlightHole | null>(null);
  const [claimHole, setClaimHole] = useState<SpotlightHole | null>(null);
  const exploreTour =
    tutorialScope === 'explore' &&
    (tutorialStep === 'explore-course' || tutorialStep === 'explore-character' || tutorialStep === 'explore-send');
  const exploreRewardTour =
    tutorialScope === 'explore' && (tutorialStep === 'explore-reward' || tutorialStep === 'explore-reward-button');
  const tourLeaveRef = useRef({
    scope: tutorialScope,
    step: tutorialStep,
    skip: skipTutorial,
  });

  useEffect(() => {
    tourLeaveRef.current = { scope: tutorialScope, step: tutorialStep, skip: skipTutorial };
  }, [skipTutorial, tutorialScope, tutorialStep]);

  // 섬으로 나가기는 한 번만. 보내기 직후 '탐험 중이면 섬으로' effect 와 보내기 버튼이 같이 뒤로 가면
  // 두 번 뒤로 가서 섬까지 닫히고 시작 화면(/welcome)으로 튕겼다.
  const leavingRef = useRef(false);
  const leaveOnce = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    leaveExplore();
  }, []);

  const finishExploreTour = useCallback(() => {
    void saveExploreIntroSeen();
    skipTutorial();
  }, [skipTutorial]);

  useFocusEffect(
    useCallback(() => {
      leavingRef.current = false;
      void syncExplore();
      return () => {
        // 탐험 화면을 나가면(뒤로가기) 화면 안 튜토리얼도 종료
        const { scope, step, skip } = tourLeaveRef.current;
        if (
          scope === 'explore' &&
          (step === 'explore-course' || step === 'explore-character' || step === 'explore-send')
        ) {
          void saveExploreIntroSeen();
          skip();
        }
      };
    }, [syncExplore]),
  );

  useEffect(() => {
    if (!exploreTour && !exploreRewardTour) {
      return;
    }
    const pad = scale(6);
    const id = requestAnimationFrame(() => {
      if (tutorialStep === 'explore-course') {
        void measureHole(courseListRef.current, pad).then(setCourseHole);
      }
      if (tutorialStep === 'explore-character') {
        void measureHole(characterRowRef.current, pad).then(setCharacterHole);
      }
      if (tutorialStep === 'explore-send') {
        // 버튼 실측 크기에 맞게 패딩을 얇게
        void measureHole(sendRef.current, scale(2)).then(setSendHole);
      }
      if (tutorialStep === 'explore-reward-button') {
        void measureHole(claimRef.current, scale(2)).then(setClaimHole);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [exploreRewardTour, exploreTour, scale, tutorialStep, step, hasExploreReward]);

  const selectedCourse = useMemo(() => getExploreCourse(selectedCourseId), [selectedCourseId]);

  const selectedCharacter = useMemo(() => getExploreCharacter(selectedCharacterId), [selectedCharacterId]);

  const activeName = useMemo(() => {
    const id = hasExploreReward ? pendingExploreGochiId : selectedCharacterId;
    return getExploreGochi(id)?.name ?? getExploreCharacter(id as ExploreCharacterId)?.name ?? '귤새';
  }, [hasExploreReward, pendingExploreGochiId, selectedCharacterId]);

  // 탐험 중 현황 페이지는 없앰 — 들어오면 섬으로 돌려보낸다
  useEffect(() => {
    if (isExploring && !hasExploreReward && !suppressStatus) {
      leaveOnce();
    }
  }, [hasExploreReward, isExploring, leaveOnce, suppressStatus]);

  /** 보유한 고치 종류만 — 레벨로 young/adult를 같이 열지 않음 */
  const ownedCharacterIds = useMemo(() => ownedExploreCharacterIds(growthStage.level), [growthStage.level]);

  const ownedCharacters = useMemo(
    () => EXPLORE_CHARACTERS.filter((entry) => entry.id !== 'egg' && ownedCharacterIds.includes(entry.id)),
    [ownedCharacterIds],
  );

  const pickDefaultCharacter = useCallback(
    (courseId: ExploreCourseId) => {
      const course = getExploreCourse(courseId);
      if (!course) {
        return;
      }
      const eligible = ownedCharacters.filter((entry) =>
        canSendExploreCharacter(entry, ownedCharacterIds, course.hours),
      );
      setSelectedCharacterId(eligible[0]?.id ?? null);
    },
    [ownedCharacterIds, ownedCharacters],
  );

  /** 이 시간의 코스에 보낼 수 있는 고치가 하나라도 있나 */
  const courseReachable = (hours: number) =>
    ownedCharacters.some((entry) => canSendExploreCharacter(entry, ownedCharacterIds, hours));
  const tutorialCourseStep = tutorialScope === 'explore' && tutorialStep === 'explore-course';
  /** 지금 고치가 갈 수 있는 가장 긴 코스 안내 (예: '2시간 코스까지'). 제한 없는 고치가 있으면 null */
  const reachLimitLabel = ownedCharacters.some((entry) => entry.maxHours == null)
    ? null
    : ownedCharacters.length > 0
      ? `${Math.max(...ownedCharacters.map((entry) => entry.maxHours ?? 0))}시간 코스까지`
      : null;

  const onSelectCourse = (courseId: ExploreCourseId) => {
    if (!exploreForestUnlocked || exploreRemaining <= 0 || isExploring || hasExploreReward) {
      return;
    }
    const course = getExploreCourse(courseId);
    if (tutorialCourseStep && course && !courseReachable(course.hours)) {
      return;
    }
    setSelectedCourseId(courseId);
    pickDefaultCharacter(courseId);
    setStep('character');
    if (tutorialScope === 'explore' && tutorialStep === 'explore-course') {
      goTutorial('explore-character');
    }
  };

  const onBack = () => {
    if (step === 'character' && !isExploring && !hasExploreReward) {
      setStep('course');
      if (tutorialScope === 'explore' && (tutorialStep === 'explore-character' || tutorialStep === 'explore-send')) {
        goTutorial('explore-course');
      }
      return;
    }
    leaveOnce();
  };

  const canDispatch =
    canStartExplore &&
    !!selectedCourse &&
    !!selectedCharacter &&
    canSendExploreCharacter(selectedCharacter, ownedCharacterIds, selectedCourse.hours);

  const onDispatch = async () => {
    if (!canDispatch || sending || !selectedCourse || !selectedCharacter) {
      return;
    }
    setSending(true);
    try {
      const ok = await startExplore({
        gochiId: selectedCharacter.id,
        durationMs: exploreTripDurationMs(selectedCourse, tutorialScope === 'explore'),
      });
      if (ok) {
        if (tutorialScope === 'explore') {
          // 홈에서 진행 중 안내로 이어간다 (blur 정리에서 끊기지 않게 ref 먼저 맞춤)
          tourLeaveRef.current = {
            scope: 'explore',
            step: 'explore-progress',
            skip: skipTutorial,
          };
          goTutorial('explore-progress');
        }
        setSuppressStatus(true);
        leaveOnce();
      }
    } finally {
      setSending(false);
    }
  };

  const onClaim = async () => {
    if (!hasExploreReward || claiming) {
      return;
    }
    setClaiming(true);
    try {
      await claimExploreEgg(tutorialScope === 'explore' ? { eggId: EXPLORE_TUTORIAL_EGG_ID } : undefined);
      if (
        tutorialScope === 'explore' &&
        (tutorialStep === 'explore-reward' || tutorialStep === 'explore-reward-button')
      ) {
        void saveExploreRewardIntroSeen();
        skipTutorial();
      }
    } finally {
      setClaiming(false);
    }
  };

  const padX = scale(16);
  const border = scale(gachiUi.border);

  return (
    <View style={{ flex: 1, backgroundColor: gachiUi.cream, paddingTop: insets.top }}>
      {/* 와이어프레임 위 줄: 뒤로 · 모험 보내기 · 귤 알약 (상점과 같은 모양) */}
      <StoreHeader title="모험 보내기" onBack={onBack} />

      {hasExploreReward && !suppressStatus ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: padX,
            paddingTop: scale(12),
            paddingBottom: Math.max(insets.bottom, scale(20)) + scale(12),
            gap: scale(14),
            alignItems: 'center',
          }}>
          <ExploreWaitingAnim gochiId={pendingExploreGochiId} variant="full" />
          <View
            style={{
              width: '100%',
              padding: scale(14),
              borderWidth: border,
              borderColor: gachiUi.ink,
              backgroundColor: gachiUi.panel,
              borderRadius: scale(8),
              gap: scale(8),
              alignItems: 'center',
            }}>
            <GalmuriText size={12} bold center>
              고치가 무언가를 찾아왔수다!
            </GalmuriText>
            <GalmuriText size={9} color={gachiUi.inkSoft} center>
              {activeName}가 숲에서 무언가를 들고 돌아왔어요
            </GalmuriText>
          </View>
          <View
            ref={claimRef}
            collapsable={false}
            onLayout={() => {
              if (tutorialStep === 'explore-reward-button') {
                void measureHole(claimRef.current, scale(2)).then(setClaimHole);
              }
            }}>
            <GachiButton
              label={claiming ? '받는 중…' : '받아 봅서'}
              tone="green"
              width="wide"
              disabled={claiming}
              onPress={() => {
                void onClaim();
              }}
            />
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: padX,
            paddingTop: scale(8),
            paddingBottom: Math.max(insets.bottom, scale(20)) + scale(12),
            gap: scale(12),
          }}>
          {step === 'course' ? (
            <>
              <GalmuriText size={11} color={WIRE_SUB} center>
                오늘 남은 모험 {exploreRemaining}/{exploreDailyLimit} · 매일 0시 충전
              </GalmuriText>

              {!exploreForestUnlocked ? (
                <View
                  style={{
                    padding: scale(12),
                    borderWidth: border,
                    borderColor: gachiUi.ink,
                    backgroundColor: gachiUi.beige,
                    borderRadius: scale(8),
                  }}>
                  <GalmuriText size={11} bold center>
                    서쪽 숲을 먼저 열어주세요
                  </GalmuriText>
                  <GalmuriText size={9} color={gachiUi.inkSoft} center>
                    섬 넓히기로 서쪽 숲을 열면 모험할 수 있어요
                  </GalmuriText>
                </View>
              ) : null}

              <View
                ref={courseListRef}
                collapsable={false}
                onLayout={() => {
                  if (tutorialStep === 'explore-course') {
                    void measureHole(courseListRef.current, scale(6)).then(setCourseHole);
                  }
                }}
                style={{ gap: scale(12) }}>
                {EXPLORE_COURSES.map((course) => {
                  // 튜토리얼 중엔 지금 고치가 갈 수 있는 코스만 고른다. 못 가는 코스(어린 귤새 → 8시간)를 고르면
                  // 다음 단계에서 고치 카드가 잠겨 누를 수 없고, 안내가 화면을 덮어 '건너뛰기'만 남았다.
                  const tourBlocked = tutorialCourseStep && !courseReachable(course.hours);
                  const disabled = !exploreForestUnlocked || exploreRemaining <= 0 || tourBlocked;
                  return (
                    <View
                      key={course.id}
                      style={{
                        flexDirection: 'row',
                        gap: scale(16),
                        padding: scale(12),
                        borderWidth: border,
                        borderColor: WIRE_INK,
                        backgroundColor: WIRE_CARD,
                        borderRadius: scale(4),
                        opacity: disabled ? 0.55 : 1,
                      }}>
                      <View
                        style={{
                          width: scale(96),
                          height: scale(96),
                          borderRadius: scale(4),
                          backgroundColor: ICON_GREEN,
                          borderWidth: border,
                          borderColor: WIRE_INK,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <Image
                          source={course.icon}
                          style={{ width: scale(64), height: scale(64), ...pixelImageStyle }}
                          contentFit="contain"
                        />
                      </View>
                      <View style={{ flex: 1, gap: scale(8), paddingTop: scale(6) }}>
                        <GalmuriText size={15} bold style={{ fontFamily: galmuri.bold }}>
                          {course.name}
                        </GalmuriText>
                        <GalmuriText size={11} color={WIRE_SUB}>
                          {course.hours}시간 · 알 {course.eggChance}% / {course.itemLabel} {course.itemChance}%
                        </GalmuriText>
                        {tourBlocked && reachLimitLabel ? (
                          <GalmuriText size={10} color={WIRE_SUB}>
                            지금 고치는 {reachLimitLabel}
                          </GalmuriText>
                        ) : null}
                        <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                          <WireSmallButton label="선택" disabled={disabled} onPress={() => onSelectCourse(course.id)} />
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              <View
                style={{
                  minHeight: scale(64),
                  justifyContent: 'center',
                  paddingHorizontal: scale(12),
                  borderWidth: border,
                  borderColor: WIRE_INK,
                  backgroundColor: TIP_MINT,
                  borderRadius: scale(4),
                }}>
                <GalmuriText size={11} center>
                  귤새는 숲을 좋아해요 · 동백 숲길 보상 +10%
                </GalmuriText>
              </View>
            </>
          ) : (
            <>
              <View style={{ gap: scale(10), alignItems: 'center', marginTop: scale(8) }}>
                <GalmuriText size={16} bold center style={{ fontFamily: galmuri.bold }}>
                  누구를 보낼까요?
                </GalmuriText>
                <GalmuriText size={11} color={WIRE_SUB} center>
                  가지고 있는 캐릭터만 보낼 수 있어요
                </GalmuriText>
              </View>

              <View
                ref={characterRowRef}
                collapsable={false}
                onLayout={() => {
                  if (tutorialStep === 'explore-character') {
                    void measureHole(characterRowRef.current, scale(6)).then(setCharacterHole);
                  }
                }}
                style={{ flexDirection: 'row', justifyContent: 'center', gap: scale(14), marginTop: scale(12) }}>
                {ownedCharacters.length === 0 ? (
                  <View
                    style={{
                      flex: 1,
                      paddingVertical: scale(16),
                      paddingHorizontal: scale(12),
                      borderWidth: border,
                      borderColor: gachiUi.ink,
                      backgroundColor: gachiUi.panel,
                      borderRadius: scale(10),
                    }}>
                    <GalmuriText size={9} color={gachiUi.inkSoft} center>
                      보낼 수 있는 고치가 없어요. 부화한 뒤 다시 와요
                    </GalmuriText>
                  </View>
                ) : (
                  ownedCharacters.map((character) => {
                    const courseHours = selectedCourse?.hours ?? 0;
                    const unlocked = selectedCourse
                      ? canSendExploreCharacter(character, ownedCharacterIds, courseHours)
                      : false;
                    const lockReason = selectedCourse
                      ? exploreCharacterLockReason(character, ownedCharacterIds, courseHours)
                      : null;
                    const selected = selectedCharacterId === character.id;
                    return (
                      <Pressable
                        key={character.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected, disabled: !unlocked }}
                        disabled={!unlocked}
                        onPress={() => {
                          setSelectedCharacterId(character.id);
                          if (tutorialScope === 'explore' && tutorialStep === 'explore-character') {
                            goTutorial('explore-send');
                          }
                        }}
                        style={{ width: scale(112), alignItems: 'center', opacity: unlocked ? 1 : 0.45 }}>
                        {/* 와이어프레임 카드(112×132): 성장 단계가 아니라 캐릭터 종류(귤새·노루…)로 보여 준다 */}
                        <KitCard
                          width={scale(112)}
                          height={scale(132)}
                          selected={selected}
                          picture={
                            <Image
                              source={CHARACTER_ART[character.id] ?? character.icon}
                              style={{ width: scale(64), height: scale(64), ...pixelImageStyle }}
                              contentFit="contain"
                            />
                          }
                          name={
                            <GalmuriText size={11} center numberOfLines={1}>
                              {characterKindName(character.id, character.name)}
                            </GalmuriText>
                          }
                        />
                        <GalmuriText
                          size={10}
                          color={WIRE_SUB}
                          center
                          numberOfLines={2}
                          style={{ marginTop: scale(8) }}>
                          {lockReason ?? character.detail}
                        </GalmuriText>
                      </Pressable>
                    );
                  })
                )}
              </View>

              {selectedCourse ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: scale(16),
                    minHeight: scale(120),
                    paddingHorizontal: scale(16),
                    marginTop: scale(16),
                    borderWidth: border,
                    borderColor: WIRE_INK,
                    backgroundColor: WIRE_CARD,
                    borderRadius: scale(4),
                  }}>
                  <Image
                    source={selectedCourse.icon}
                    style={{ width: scale(64), height: scale(64), ...pixelImageStyle }}
                    contentFit="contain"
                  />
                  <View style={{ flex: 1, gap: scale(8) }}>
                    <GalmuriText size={14} bold style={{ fontFamily: galmuri.bold }}>
                      {selectedCourse.name} · {selectedCourse.hours}시간
                    </GalmuriText>
                    <GalmuriText size={11} color={WIRE_SUB}>
                      {formatExploreReturnLabel(selectedCourse.hours)}
                    </GalmuriText>
                    <GalmuriText size={11} color={WIRE_SUB}>
                      오늘 5,000걸음 걸으면 30분 단축
                    </GalmuriText>
                  </View>
                </View>
              ) : null}

              <View style={{ alignItems: 'center', marginTop: scale(40) }}>
                <View
                  ref={sendRef}
                  collapsable={false}
                  onLayout={() => {
                    if (tutorialStep === 'explore-send') {
                      void measureHole(sendRef.current, scale(2)).then(setSendHole);
                    }
                  }}>
                  <AssetImageButton
                    source={uiButtons.greenAdventure}
                    label={sending ? '보내는 중…' : '모험 보내기'}
                    width={170}
                    height={40}
                    disabled={!canDispatch || sending}
                    onPress={() => {
                      void onDispatch();
                    }}
                  />
                </View>
                {!canDispatch && exploreForestUnlocked ? (
                  <GalmuriText size={8} color={gachiUi.inkSoft} center style={{ marginTop: scale(8) }}>
                    {exploreRemaining <= 0
                      ? '오늘 모험은 모두 끝났어요'
                      : ownedCharacters.length === 0
                        ? '보낼 수 있는 고치가 없어요. 부화 후 다시 와요'
                        : !selectedCharacter
                          ? '이 코스에 보낼 수 있는 고치가 없어요'
                          : '보낼 고치를 골라 주세요'}
                  </GalmuriText>
                ) : null}
              </View>
            </>
          )}
        </ScrollView>
      )}

      {tutorialStep === 'explore-course' && tutorialScope === 'explore' ? (
        <TutorialOverlay
          step={3}
          total={EXPLORE_TOUR_TOTAL}
          title="어디로 보낼거우꽈"
          body="시간이 길수록 알 가져올 확률이 높아짐수다. 원하는 코스 선택 눌러 봅서."
          hint="코스를 골라 봅서"
          placement="below"
          align="center"
          hole={courseHole ? () => courseHole : undefined}
          onSkip={finishExploreTour}
          interceptBack={false}
          zIndex={100}
        />
      ) : null}

      {tutorialStep === 'explore-character' && tutorialScope === 'explore' ? (
        <TutorialOverlay
          step={4}
          total={EXPLORE_TOUR_TOTAL}
          title="누구를 보낼거우꽈"
          body="자란 고치일수록 더 긴 코스에 갈 수 이서. 보낼 고치 눌러 봅서."
          hint="고치를 골라 봅서"
          placement="below"
          align="center"
          hole={characterHole ? () => characterHole : undefined}
          onSkip={finishExploreTour}
          interceptBack={false}
          zIndex={100}
        />
      ) : null}

      {tutorialStep === 'explore-send' && tutorialScope === 'explore' ? (
        <TutorialOverlay
          step={5}
          total={EXPLORE_TOUR_TOTAL}
          title="모험을 보내 봅서"
          body="모험 보내기 눌러그넹 고치가 떠남수다. 시간이 지나민 섬으로 돌아왕 알을 줌수다."
          hint="모험 보내기를 눌러 봅서"
          placement="above"
          align="center"
          hole={sendHole ? () => sendHole : undefined}
          onSkip={finishExploreTour}
          interceptBack={false}
          zIndex={100}
        />
      ) : null}

      {hasExploreReward && !suppressStatus && tutorialStep === 'explore-reward' && tutorialScope === 'explore' ? (
        <TutorialOverlay
          step={7}
          total={EXPLORE_TOUR_TOTAL}
          title="고치가 돌아왔수다!"
          body="고치가 숲에서 무언가 찾아왕마씸. 다음 눌러그넹 받아 봅서 확인하주."
          placement="center"
          primary={{
            label: '다음',
            onPress: () => goTutorial('explore-reward-button'),
          }}
          onSkip={() => {
            void saveExploreRewardIntroSeen();
            skipTutorial();
          }}
          interceptBack={false}
          zIndex={100}
        />
      ) : null}

      {hasExploreReward &&
      !suppressStatus &&
      tutorialStep === 'explore-reward-button' &&
      tutorialScope === 'explore' ? (
        <TutorialOverlay
          step={8}
          total={EXPLORE_TOUR_TOTAL}
          title="받아 봅서!"
          body="받아 봅서 눌러그넹 고치가 가져온 걸 확인함수다."
          hint="받아 봅서를 눌러 봅서"
          placement="above"
          align="center"
          hole={claimHole ? () => claimHole : undefined}
          onSkip={() => {
            void saveExploreRewardIntroSeen();
            skipTutorial();
          }}
          interceptBack={false}
          zIndex={100}
        />
      ) : null}

      {exploreEggReveal ? (
        <ExploreEggReward
          eggId={exploreEggReveal.eggId}
          eggCount={exploreEggReveal.eggCount}
          isNewType={exploreEggReveal.isNewType}
          onDone={acknowledgeExploreEggReveal}
        />
      ) : null}
    </View>
  );
}

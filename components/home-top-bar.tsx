import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { GachiHud, type BakedMenuKey } from '@/components/gachi-ui';
import { HomeMenuColumn } from '@/components/home-menu-column';
import { PixelAligned } from '@/components/pixel-aligned';
import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { galmuri } from '@/constants/gachi-ui';
import { usePlayState } from '@/components/play-state';
import { FeatureHelpButton } from '@/components/tutorial/feature-help';
import { getCreatureXpRatio, getOverallXpRatio } from '@/constants/growth';
import { useResponsive } from '@/hooks/use-responsive';
import { snapArt } from '@/lib/pixel-snap';
import { playSound } from '@/lib/sound';

const SHOP_ROUTE = '/(tabs)/shop' as Href;
const COLLECTION_ROUTE = '/collection' as Href;
const ICON_SIZE = 32;
const ICON_GAP = 6;
const ICON_COLUMN_MARGIN = 8;
const LEVEL_BAR_WIDTH = 200;
const LEVEL_BAR_ART = 1024;
const LEVEL_BAR_ASPECT = 1024 / 256;
const LEVEL_SEGMENT_LEFTS = [
  24, 72, 120, 168, 216, 272, 320, 368, 416, 464, 520, 568, 616, 664, 712, 768, 816, 864, 912, 960,
];
const LEVEL_SEGMENT = { width: 40, top: 16, height: 96, bleed: 4 };
const LEVEL_BOX = { left: 24, top: 136, width: 316, height: 88 };
const LEVEL_TEXT_LEFT = 32;
const LEVEL_EMPTY_COLOR = '#816e50';
/** HUD 글자 색 — 경험치 바 테두리와 어울리는 진한 갈색 */
const HUD_INK = '#4A3A28';
const LEVEL_COIN_SIZE = 16;
const MENU_ART_PIXELS = 32;
const MENU_SIDE_GAP = 5;
const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

export type HomeMenuActions = {
  onProfile?: () => void;
  onSettings?: () => void;
  onGuide?: () => void;
  onTutorial?: () => void;
  onToggleSound?: () => void;
  soundOn?: boolean;
  onReset?: () => Promise<void> | void;
};

export function useHomeTopLayout() {
  const { scale } = useResponsive();
  const iconSize = scale(ICON_SIZE);
  const gap = scale(ICON_GAP);
  return {
    iconsInset: iconSize + scale(ICON_COLUMN_MARGIN),
    iconsHeight: iconSize * 3 + gap * 2,
  };
}

export function homeShopIconCenter(scale: (value: number) => number, insetTop: number) {
  return {
    fromRight: scale(14) + scale(ICON_SIZE) / 2,
    fromTop: insetTop + scale(8) + scale(ICON_SIZE) + scale(ICON_GAP) + scale(ICON_SIZE) / 2,
    size: scale(ICON_SIZE),
  };
}

export function HomeTopIcons({
  top,
  side,
  menuActions,
  onHelp,
  iconSize = ICON_SIZE,
  iconGap = ICON_GAP,
}: {
  top: number;
  side: number;
  menuActions?: HomeMenuActions;
  onHelp?: () => void;
  iconSize?: number;
  iconGap?: number;
}) {
  const { scale } = useResponsive();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const menuProgress = useSharedValue(0);
  const menuButtonScale = useSharedValue(1);
  const menuSlide = scale(16);

  const slot = scale(iconSize);
  const menuArt = snapArt(slot, MENU_ART_PIXELS);

  useEffect(() => {
    if (menuOpen) {
      setMenuMounted(true);
      menuProgress.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) });
      return;
    }
    if (menuProgress.value === 0) {
      return;
    }
    menuProgress.value = withTiming(0, { duration: 170, easing: Easing.in(Easing.cubic) }, (finished) => {
      if (finished) {
        runOnJS(setMenuMounted)(false);
      }
    });
  }, [menuOpen, menuProgress]);

  const menuStyle = useAnimatedStyle(() => ({
    opacity: menuProgress.value,
    transform: [{ translateX: (1 - menuProgress.value) * menuSlide }],
  }));
  const menuButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: menuButtonScale.value }],
  }));

  const popMenuButton = () => {
    menuButtonScale.value = withSequence(
      withTiming(0.9, { duration: 80, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 150, easing: Easing.out(Easing.cubic) }),
    );
  };

  const toggleMenu = () => {
    // 메뉴는 클릭 소리 (나침반만 뽀잉 열고 닫기 짝)
    playSound('ui-tap');
    popMenuButton();
    setMenuOpen((open) => !open);
  };

  const closeMenu = () => {
    if (!menuOpen) {
      return;
    }
    playSound('ui-close');
    setMenuOpen(false);
  };

  const pick = (key: BakedMenuKey) => {
    playSound('ui-tap');
    onSelect(key);
    setMenuOpen(false);
  };

  const onSelect = (key: BakedMenuKey) => {
    if (key === 'profile') {
      menuActions?.onProfile?.();
      return;
    }
    if (key === 'settings') {
      menuActions?.onSettings?.();
      return;
    }
    if (key === 'help') {
      // 있는 것 하나만 부른다. (예전 `a?.() ?? b?.()` 는 a 가 undefined 를 돌려줘서 셋을 다 불렀다:
      // 튜토리얼 시트 + 온보딩 다시 보기 + 도움말이 한꺼번에 떴다)
      const help = menuActions?.onTutorial ?? menuActions?.onGuide ?? onHelp;
      help?.();
      return;
    }
    // 로그아웃: 아직 계정이 없어 시작 화면으로만 돌아간다.
    // (예전엔 로컬 데이터 초기화로 이어져, 한 번 잘못 누르면 귤·경험치·섬이 다 지워졌다. 초기화는 홈의 테스트 버튼으로)
    if (router.canDismiss()) router.dismissAll();
    router.replace('/welcome' as Href);
  };

  return (
    <>
    {menuOpen ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="메뉴 닫기"
        onPress={closeMenu}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 9 }}
      />
    ) : null}
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top,
        left: side,
        right: side,
        zIndex: 10,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'flex-start',
        gap: scale(MENU_SIDE_GAP),
      }}>
      {menuMounted ? (
        <Animated.View pointerEvents={menuOpen ? 'auto' : 'none'} style={menuStyle}>
          <HomeMenuColumn onSelect={pick} />
        </Animated.View>
      ) : null}
      <View style={{ gap: scale(iconGap) }}>
        <Animated.View style={menuButtonStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={menuOpen ? '메뉴 닫기' : '메뉴'}
            accessibilityState={{ expanded: menuOpen }}
            onPress={toggleMenu}
            hitSlop={4}
            style={({ pressed }) => ({
              width: slot,
              height: slot,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.75 : 1,
            })}>
            <PixelAligned>
              <Image
                source={
                  menuOpen
                    ? require('@/assets/ui/buttons/btn-square-close.png')
                    : require('@/assets/ui/buttons/btn-square-menu.png')
                }
                style={{ width: menuArt, height: menuArt, ...crispStyle }}
                contentFit="fill"
              />
            </PixelAligned>
          </Pressable>
        </Animated.View>
        <View style={{ gap: scale(iconGap) }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="상점"
            onPress={() => {
              playSound('ui-tap');
              router.navigate(SHOP_ROUTE);
            }}
            hitSlop={4}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
            <PixelAligned>
              <Image
                source={require('@/assets/pixel/icon-shop.png')}
                style={{ width: slot, height: slot }}
                contentFit="contain"
              />
            </PixelAligned>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="도감"
            onPress={() => {
              playSound('ui-tap');
              router.push(COLLECTION_ROUTE);
            }}
            hitSlop={4}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
            <PixelAligned>
              <Image
                source={require('@/assets/pixel/icon-book.png')}
                style={{ width: slot, height: slot }}
                contentFit="contain"
              />
            </PixelAligned>
          </Pressable>
          {onHelp ? <FeatureHelpButton size={iconSize} onPress={onHelp} /> : null}
        </View>
      </View>
    </View>
    </>
  );
}

export function HomeTopBar({ coinRowExtra }: { coinRowExtra?: ReactNode }) {
  const { scale } = useResponsive();
  const { coins, xp } = usePlayState();
  const xpRatio = useMemo(() => getOverallXpRatio(xp), [xp]);

  return (
    <View style={{ gap: scale(6) }}>
      <GachiHud coins={coins} xpRatio={xpRatio} />
      {coinRowExtra}
    </View>
  );
}

export function HomeLevelBar() {
  const { scale } = useResponsive();
  const { coins, xp, growthStage } = usePlayState();

  const ratio = useMemo(() => getCreatureXpRatio(xp), [xp]);
  const barWidth = scale(LEVEL_BAR_WIDTH);
  const barHeight = barWidth / LEVEL_BAR_ASPECT;
  const k = barWidth / LEVEL_BAR_ART;
  const filled = Math.round(ratio * LEVEL_SEGMENT_LEFTS.length);

  return (
    <View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`경험치, 레벨 ${growthStage.level}`}
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(ratio * 100),
        }}
        style={{ width: barWidth, height: barHeight }}>
        <Image
          source={require('@/assets/pixel/xp-bar-level.png')}
          style={{ position: 'absolute', width: barWidth, height: barHeight }}
          contentFit="fill"
        />
        {LEVEL_SEGMENT_LEFTS.slice(filled).map((left) => (
          <View
            key={left}
            style={{
              position: 'absolute',
              left: (left - LEVEL_SEGMENT.bleed) * k,
              top: LEVEL_SEGMENT.top * k,
              width: (LEVEL_SEGMENT.width + LEVEL_SEGMENT.bleed * 2) * k,
              height: LEVEL_SEGMENT.height * k,
              backgroundColor: LEVEL_EMPTY_COLOR,
            }}
          />
        ))}
        <View
          style={{
            position: 'absolute',
            left: LEVEL_BOX.left * k,
            top: LEVEL_BOX.top * k,
            width: LEVEL_BOX.width * k,
            height: LEVEL_BOX.height * k,
            // Lv 는 칸 왼쪽에 붙인다 (칸 안 왼쪽 여백 = 그림 32px)
            alignItems: 'flex-start',
            justifyContent: 'center',
            paddingLeft: LEVEL_TEXT_LEFT * k,
          }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            {/* 앱 글꼴(갈무리)로 통일. 예전 PixelText 는 다른 글꼴이라 HUD 에서 튀었다 */}
            <GalmuriText size={9} color={HUD_INK} style={{ fontFamily: galmuri.bold }}>
              Lv.
            </GalmuriText>
            <GalmuriText size={13} color={HUD_INK} style={{ fontFamily: galmuri.bold, marginLeft: 1 }}>
              {growthStage.level}
            </GalmuriText>
          </View>
        </View>
      </View>
      <View
        accessible
        accessibilityLabel={`귤 ${coins}개`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: scale(4) }}>
        <Image
          source={require('@/assets/pixel/icon-tangerine.png')}
          style={{
            width: scale(LEVEL_COIN_SIZE),
            height: scale(LEVEL_COIN_SIZE),
          }}
          contentFit="contain"
        />
        <GalmuriText size={12} color={HUD_INK} style={{ fontFamily: galmuri.bold }}>
          {coins}
        </GalmuriText>
      </View>
    </View>
  );
}

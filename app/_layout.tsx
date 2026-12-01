import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { SoundLab } from '@/components/dev/sound-lab';
import { FpsMeter } from '@/components/dev/fps-meter';
import { PlayStateProvider } from '@/components/play-state';
import { ProgressHomeInvite } from '@/components/progression/progress-home-invite';
import { TutorialProvider } from '@/components/tutorial/tutorial-provider';
import { palette } from '@/constants/palette';
import { initSound } from '@/lib/sound';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** 첫 화면은 웰컴. `/` 는 Redirect, 섬은 `/(tabs)/island` */
export const unstable_settings = {
  initialRouteName: 'welcome',
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Galmuri7: require('@/assets/fonts/Galmuri7.ttf'),
    Galmuri9: require('@/assets/fonts/Galmuri9.ttf'),
    Galmuri11: require('@/assets/fonts/Galmuri11.ttf'),
    'Galmuri11-Bold': require('@/assets/fonts/Galmuri11-Bold.ttf'),
    Galmuri14: require('@/assets/fonts/Galmuri14.ttf'),
  });

  // 효과음·배경음 준비 (웹은 첫 터치 때 배경음 시작)
  useEffect(() => {
    initSound();
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PlayStateProvider>
        <TutorialProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: palette.cream },
              // 화면을 옆으로 밀어 '다른 페이지로 넘어가는' 느낌 대신 게임 창처럼 짧게 페이드
              animation: 'fade',
              animationDuration: 180,
            }}>
            <Stack.Screen name="welcome" />
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="home" />
            {/* 도감은 섬 위에 뜨는 창: 섬을 내리지 않고 그 위에 겹쳐 연다 */}
            <Stack.Screen name="collection" options={{ presentation: 'transparentModal', contentStyle: { backgroundColor: 'transparent' } }} />
          </Stack>
          <ProgressHomeInvite />
          {/* 개발용 FPS 측정기. .env 에 EXPO_PUBLIC_FPS_METER=1 일 때만 보인다 */}
          <FpsMeter />
          {/* 소리 고르기 (시험용, 웹): 버튼 누르면 방금 난 소리를 ◀ ▶ 로 바꿔 끼움 */}
          <SoundLab />
        </TutorialProvider>
      </PlayStateProvider>
    </GestureHandlerRootView>
  );
}

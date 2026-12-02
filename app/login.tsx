import { Image } from 'expo-image';
import { Redirect, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetImageButton } from '@/components/gachi-ui/asset-image-button';
import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { GachiTextField } from '@/components/gachi-ui/gachi-text-field';
import { AUTH_ENABLED, AUTH_PAGES_ENABLED } from '@/constants/auth';
import { gachiUi } from '@/constants/gachi-ui';
import { ISLAND_HOME } from '@/constants/routes';
import { uiButtons, uiCharacter, uiHud, uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';

const pixelImageStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

/** 와이어프레임 로그인 (PDF 2페이지) */
export default function LoginScreen() {
  const { scale, width } = useResponsive();
  const insets = useSafeAreaInsets();
  const [autoLogin, setAutoLogin] = useState(true);
  const u = useWireUnit();

  // 로그인 페이지만 끄고, 웰컴은 유지한다
  if (!AUTH_PAGES_ENABLED) {
    return <Redirect href={'/welcome' as Href} />;
  }

  const enter = () => {
    // 웰컴·로그인 스택을 비우고 섬으로. `/(tabs)` 는 `/` 로 접혀 웰컴으로 돌아가므로 island 경로만 쓴다.
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace(ISLAND_HOME);
  };

  return (
    <View style={{ flex: 1, backgroundColor: gachiUi.cream }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: insets.top + scale(24),
          paddingBottom: insets.bottom + scale(24),
          paddingHorizontal: scale(24),
          alignItems: 'center',
        }}
        keyboardShouldPersistTaps="handled">
        {/* 와이어프레임 D02: 로고 264×88 → 귤새 128 → 입력칸 280×36 두 개 → 자동 로그인 → 버튼 */}
        <Image
          source={uiHud.logo}
          // 새 로고(12/02, 노션 디자인)는 도트 칸이 고르지 않은 큰 그림이라 부드럽게 줄인다 (pixelated 면 잎·외곽선이 들쭉날쭉)
          style={{ width: scale(264), height: scale(88) }}
          contentFit="contain"
          accessibilityLabel="가치고치"
        />
        <Image
          source={uiCharacter.adult}
          style={{ width: scale(128), height: scale(128), marginTop: scale(22), ...pixelImageStyle }}
          contentFit="contain"
        />

        <View style={{ marginTop: scale(52), gap: scale(12) }}>
          <GachiTextField
            framed
            placeholder="이메일을 작성하세요"
            editable={AUTH_ENABLED}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <GachiTextField framed placeholder="비밀번호를 입력하세요" editable={AUTH_ENABLED} secureTextEntry />
        </View>

        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="자동 로그인"
          accessibilityState={{ checked: autoLogin }}
          onPress={() => setAutoLogin((v) => !v)}
          style={{
            width: Math.min(scale(280), width - scale(48)),
            marginTop: scale(16),
            flexDirection: 'row',
            alignItems: 'center',
            gap: scale(10),
          }}>
          <Image
            source={autoLogin ? uiWire.toggleOn : uiWire.toggleOff}
            style={{ width: 48 * u, height: 28 * u, ...pixelImageStyle }}
            contentFit="contain"
          />
          <GalmuriText size={12}>자동 로그인</GalmuriText>
        </Pressable>

        <View style={{ alignItems: 'center', gap: scale(4), marginTop: scale(32) }}>
          <AssetImageButton source={uiButtons.greenLogin} label="들어가게" width={204} height={60} onPress={enter} />
          <AssetImageButton
            source={uiButtons.beigeSignup}
            label="회원가입허게"
            width={204}
            height={44}
            onPress={() => router.push('/signup' as Href)}
          />
          {!AUTH_ENABLED ? (
            <GalmuriText size={11} color={gachiUi.inkSoft} center style={{ marginTop: scale(12) }}>
              백엔드 연동 전이라 홈으로 바로 들어갈 수 있어요
            </GalmuriText>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

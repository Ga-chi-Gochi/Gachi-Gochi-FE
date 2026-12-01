import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { wireColor } from '@/components/gachi-ui/wire-kit';
import { galmuri } from '@/constants/gachi-ui';
import { uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { getSoundSettings, onSoundSettings, playSound, setSoundSetting, type SoundSettings } from '@/lib/sound';

const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;
/** 메뉴 판 그림 글자색 */
const MENU_INK = '#503E2C';

const ROWS: { key: keyof SoundSettings; label: string; hint: string }[] = [
  { key: 'music', label: '배경음', hint: '섬 노래 · 파도 소리' },
  { key: 'sfx', label: '효과음', hint: '버튼 · 보상 · 화산 소리' },
];

/** 설정 화면의 소리 켜기·끄기 (배경음 · 효과음). 기기에 저장되고, 로컬 데이터 초기화와는 따로 남는다 */
export function SoundSettingsRows({ compact = false }: { compact?: boolean }) {
  const { scale } = useResponsive();
  const [settings, setSettings] = useState<SoundSettings>(getSoundSettings);

  useEffect(() => onSoundSettings(() => setSettings(getSoundSettings())), []);

  const toggle = (key: keyof SoundSettings) => {
    const on = !settings[key];
    setSoundSetting(key, on);
    // 켰을 때만 '톡' (끄는 순간엔 조용히)
    if (on) playSound('ui-tap');
  };

  return (
    <View style={{ gap: scale(compact ? 2 : 8) }}>
      {ROWS.map((row) => {
        const on = settings[row.key];
        return (
          <Pressable
            key={row.key}
            accessibilityRole="switch"
            accessibilityLabel={row.label}
            accessibilityState={{ checked: on }}
            onPress={() => toggle(row.key)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: scale(compact ? 4 : 6),
              opacity: pressed ? 0.8 : 1,
            })}>
            <View style={{ gap: scale(2) }}>
              <GalmuriText
                size={compact ? 22 : 14}
                color={compact ? MENU_INK : wireColor.ink}
                style={compact ? { fontFamily: galmuri.regular } : undefined}>
                {row.label}
              </GalmuriText>
              {compact ? null : (
                <GalmuriText size={11} color={wireColor.sub}>
                  {row.hint}
                </GalmuriText>
              )}
            </View>
            <Image
              source={on ? uiWire.toggleOn : uiWire.toggleOff}
              accessibilityLabel={on ? '켜짐' : '꺼짐'}
              style={{ width: scale(compact ? 40 : 48), height: scale(compact ? 23 : 28), ...crispStyle }}
              contentFit="fill"
            />
          </Pressable>
        );
      })}
    </View>
  );
}

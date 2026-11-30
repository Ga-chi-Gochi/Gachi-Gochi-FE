import { Image } from 'expo-image';
import { Platform, Pressable, View } from 'react-native';

import type { BakedMenuKey } from '@/components/gachi-ui';
import { uiPopups } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';

/** menu-panel.png(200×164) 안 글자 줄 4개 — 위에서부터 */
const ITEMS: { key: BakedMenuKey; label: string }[] = [
  { key: 'profile', label: '내 정보' },
  { key: 'settings', label: '알림 설정' },
  { key: 'help', label: '도움말' },
  { key: 'logout', label: '로그아웃' },
];
const PANEL = { width: 200, height: 164, padY: 8 };
const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

/**
 * 와이어프레임 D06: 메뉴 버튼을 누르면 버튼 왼쪽에 글자 메뉴 판이 뜬다.
 * 뒤 화면은 어둡게 하지 않고 그대로 둔다. 닫기는 메뉴 버튼 자리의 X.
 */
export function HomeMenuColumn({ onSelect }: { onSelect: (key: BakedMenuKey) => void }) {
  const { scale } = useResponsive();
  const width = scale(PANEL.width);
  const height = scale(PANEL.height);
  const padY = scale(PANEL.padY);
  const row = (height - padY * 2) / ITEMS.length;

  return (
    <View style={{ width, height }}>
      <Image source={uiPopups.menuPanel} style={{ position: 'absolute', width, height, ...crispStyle }} contentFit="fill" />
      {ITEMS.map((item, index) => (
        <Pressable
          key={item.key}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          onPress={() => onSelect(item.key)}
          style={({ pressed }) => ({
            position: 'absolute',
            left: scale(8),
            right: scale(8),
            top: padY + row * index,
            height: row,
            backgroundColor: pressed ? 'rgba(58,42,30,0.12)' : 'transparent',
          })}
        />
      ))}
    </View>
  );
}

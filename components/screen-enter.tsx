import { useEffect, useState, type ReactNode } from 'react';
import { useIsFocused } from 'expo-router';
import { Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';

/**
 * 화면이 열릴 때 '새 페이지로 넘어간' 느낌 대신 게임 창처럼 살짝 떠오르게 한다.
 * 폰 앱은 스택 전환 자체를 짧은 페이드로 바꿨고(app/_layout), 웹은 스택 전환 애니메이션이 없어 여기서 대신 한다.
 */
export function ScreenEnter({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const web = Platform.OS === 'web';
  const [t] = useState(() => new Animated.Value(web ? 0 : 1));
  // 탭 화면(상점)은 한 번 열면 계속 살아 있어서, 다시 열 때(focus)마다 다시 떠오르게 한다
  const focused = useIsFocused();

  useEffect(() => {
    if (!web || !focused) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 170, useNativeDriver: false }).start();
  }, [focused, t, web]);

  if (!web) return <>{children}</>;
  return (
    <Animated.View
      style={[
        { flex: 1, opacity: t, transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }] },
        style,
      ]}>
      {children}
    </Animated.View>
  );
}

import { useEffect, useState } from 'react';
import { Animated, Dimensions, Easing, Platform } from 'react-native';

/**
 * 아래에서 올라오는 창(시트)의 움직임.
 * Modal 의 animationType="slide" 는 어두운 바탕까지 같이 밀어 올려서, 그림자가 커튼처럼 위아래로 움직였다.
 * 그래서 Modal 은 animationType="none" 으로 두고, 바탕은 제자리에서 서서히 어두워지고(opacity) 창만 아래에서 올라오게(translateY) 한다.
 * 닫을 때도 창이 내려가고 바탕이 옅어진 뒤에 Modal 을 내린다.
 */
export function useSheetMotion(open: boolean) {
  const [backdrop] = useState(() => new Animated.Value(open ? 1 : 0));
  const [slide] = useState(() => new Animated.Value(open ? 0 : 1));
  // 닫히는 중(애니메이션이 끝날 때까지 Modal 을 띄워 둠)
  const [closing, setClosing] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setClosing(!open);
  }

  useEffect(() => {
    const native = Platform.OS !== 'web';
    if (open) {
      Animated.parallel([
        Animated.timing(backdrop, { toValue: 1, duration: 180, useNativeDriver: native }),
        Animated.timing(slide, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: native,
        }),
      ]).start();
      return;
    }
    const anim = Animated.parallel([
      Animated.timing(backdrop, { toValue: 0, duration: 160, useNativeDriver: native }),
      Animated.timing(slide, { toValue: 1, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
    ]);
    anim.start(({ finished }) => {
      if (finished) setClosing(false);
    });
    return () => anim.stop();
  }, [backdrop, open, slide]);

  const distance = Dimensions.get('window').height;
  return {
    /** Modal visible 에 넣는다 */
    visible: open || closing,
    /** 어두운 바탕을 감싸는 Animated.View 스타일 */
    backdropStyle: { opacity: backdrop },
    /** 창을 감싸는 Animated.View 스타일 */
    sheetStyle: { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, distance] }) }] },
  };
}

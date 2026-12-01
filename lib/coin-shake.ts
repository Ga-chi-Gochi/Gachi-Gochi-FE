import { useEffect, useState } from 'react';
import { Animated, Platform } from 'react-native';

/**
 * 귤이 모자랄 때 귤 숫자 칸을 흔든다 (스타듀밸리: 돈이 모자라면 돈 표시창이 흔들림).
 * 상점에서 shakeCoins() 를 부르면 화면 위 귤 알약(StoreHeader)이 좌우로 떨린다.
 */
const listeners = new Set<() => void>();

export function shakeCoins() {
  listeners.forEach((listener) => listener());
}

/** 귤 칸에 붙일 흔들림 값 (translateX) */
export function useCoinShake() {
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const run = () => {
      x.stopAnimation();
      x.setValue(0);
      const native = Platform.OS !== 'web';
      const step = (to: number, duration: number) =>
        Animated.timing(x, { toValue: to, duration, useNativeDriver: native });
      Animated.sequence([
        step(-6, 45),
        step(6, 70),
        step(-5, 70),
        step(5, 70),
        step(-3, 65),
        step(3, 65),
        step(0, 55),
      ]).start();
    };
    listeners.add(run);
    return () => {
      listeners.delete(run);
    };
  }, [x]);
  return x;
}

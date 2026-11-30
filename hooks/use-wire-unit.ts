import { useResponsive } from '@/hooks/use-responsive';
import { snapWireUnit } from '@/lib/pixel-snap';

/**
 * 와이어프레임 부품 그림을 깨지지 않게 그릴 배율. `scale(n)` 대신 `n * u` 로 쓴다.
 * dotArtPx: 그림에서 도트 한 칸이 몇 px 인지 (키트 부품 2, 걷기 판·말풍선 1)
 */
export function useWireUnit(dotArtPx = 2) {
  const { factor } = useResponsive();
  return snapWireUnit(factor, dotArtPx);
}

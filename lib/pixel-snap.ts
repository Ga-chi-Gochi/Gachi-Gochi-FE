import { PixelRatio } from 'react-native';

export function snapArt(points: number, artPixels: number): number {
  const ratio = PixelRatio.get();
  const multiple = Math.max(1, Math.round((points * ratio) / artPixels));
  return (multiple * artPixels) / ratio;
}

export function snapPoint(points: number): number {
  return PixelRatio.roundToNearestPixel(points);
}

/**
 * 와이어프레임 부품 그림(assets/ui/wireframe)은 도트 한 칸이 그림 2px(= 디자인 2pt)이다.
 * 화면 배율(factor)을 그대로 곱하면 한 칸이 2.5px 처럼 소수가 되어 칸마다 2px·3px 로 들쭉날쭉(깨짐) 그려진다.
 * 도트 한 칸이 기기 픽셀 정수배가 되도록, '디자인 1pt 를 몇 pt 로 그릴지'를 맞춰 돌려준다.
 */
export function snapWireUnit(factor: number, dotArtPx = 2): number {
  const ratio = PixelRatio.get();
  const dotDevice = Math.max(1, Math.round(dotArtPx * factor * ratio));
  return dotDevice / (dotArtPx * ratio);
}

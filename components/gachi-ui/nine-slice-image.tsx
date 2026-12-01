import { Image, type ImageSource } from 'expo-image';
import { type ReactNode } from 'react';
import { PixelRatio, Platform, View, type StyleProp, type ViewStyle } from 'react-native';

import type { WireSlices } from '@/constants/wire-slices';

const pixelImageStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

type NineSliceImageProps = {
  source: ImageSource;
  /** 원본 그림 크기 (px) */
  art: { width: number; height: number };
  /** 모서리 칸 크기 (원본 px) — 늘리지 않는 부분. slices 를 넘기면 slices.inset 을 쓴다 */
  inset: number;
  /** 원본 1px 를 몇 pt 로 그릴지 (useWireUnit 처럼 도트가 기기 픽셀 정수배가 되는 값) */
  unit: number;
  width: number;
  height: number;
  /**
   * 곧은 변·가운데 색 띠 (constants/wire-slices). 넘기면 모서리 4칸만 그림으로 그리고 나머지는 색으로 칠한다.
   * 그림 조각을 늘려 붙이면 기기·배율에 따라 조각 사이에 가는 선(이음새)이 비쳐서 이렇게 그린다.
   */
  slices?: WireSlices;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** 도트 판·버튼 그림을 모서리는 그대로, 가운데만 늘려서 원하는 크기로 그린다. */
export function NineSliceImage({ source, art, inset: insetProp, unit, width, height, slices, children, style }: NineSliceImageProps) {
  const ratio = PixelRatio.get();
  const snap = (v: number) => Math.round(v * ratio) / ratio;
  const inset = slices?.inset ?? insetProp;
  const corner = snap(inset * unit);
  const W = snap(width);
  const H = snap(height);
  const x2 = Math.max(corner, W - corner);
  const y2 = Math.max(corner, H - corner);

  /** 그림의 (sx, sy) 부터 corner 크기만큼을 늘리지 않고 잘라 보여 준다 */
  const cornerPiece = (key: string, left: number, top: number, sx: number, sy: number) => (
    <View key={key} pointerEvents="none" style={{ position: 'absolute', left, top, width: corner, height: corner, overflow: 'hidden' }}>
      <Image
        source={source}
        style={{ position: 'absolute', left: -snap(sx * unit), top: -snap(sy * unit), width: snap(art.width * unit), height: snap(art.height * unit), ...pixelImageStyle }}
        contentFit="fill"
      />
    </View>
  );

  if (slices) {
    const stripes = (list: WireSlices['top'], horizontal: boolean) => {
      let at = 0;
      return list.map(([color, px], index) => {
        const start = snap(at * unit);
        at += px;
        const size = snap(at * unit) - start;
        return (
          <View
            key={index}
            style={
              horizontal
                ? { position: 'absolute', top: start, left: 0, right: 0, height: size, backgroundColor: color }
                : { position: 'absolute', left: start, top: 0, bottom: 0, width: size, backgroundColor: color }
            }
          />
        );
      });
    };
    const midW = x2 - corner;
    const midH = y2 - corner;
    return (
      <View style={[{ width: W, height: H }, style]}>
        <View pointerEvents="none" style={{ position: 'absolute', left: corner, top: corner, width: midW, height: midH, backgroundColor: slices.center }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: corner, top: 0, width: midW, height: corner }}>
          {stripes(slices.top, true)}
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: corner, top: y2, width: midW, height: corner }}>
          {stripes(slices.bottom, true)}
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: corner, width: corner, height: midH }}>
          {stripes(slices.left, false)}
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: x2, top: corner, width: corner, height: midH }}>
          {stripes(slices.right, false)}
        </View>
        {cornerPiece('tl', 0, 0, 0, 0)}
        {cornerPiece('tr', x2, 0, art.width - inset, 0)}
        {cornerPiece('bl', 0, y2, 0, art.height - inset)}
        {cornerPiece('br', x2, y2, art.width - inset, art.height - inset)}
        {children}
      </View>
    );
  }

  // 색 띠가 없는 그림: 9칸 모두 그림 조각을 늘려 붙인다 (조각 경계는 기기 픽셀에 맞춤)
  const xs = [0, corner, x2, W];
  const ys = [0, corner, y2, H];
  const srcX = [0, inset, art.width - inset, art.width];
  const srcY = [0, inset, art.height - inset, art.height];
  return (
    <View style={[{ width: W, height: H }, style]}>
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => {
          const dw = xs[c + 1] - xs[c];
          const dh = ys[r + 1] - ys[r];
          if (dw <= 0 || dh <= 0) return null;
          const fx = dw / (srcX[c + 1] - srcX[c]);
          const fy = dh / (srcY[r + 1] - srcY[r]);
          return (
            <View
              key={`${r}-${c}`}
              pointerEvents="none"
              style={{ position: 'absolute', left: xs[c], top: ys[r], width: dw, height: dh, overflow: 'hidden' }}>
              <Image
                source={source}
                style={{ position: 'absolute', left: -srcX[c] * fx, top: -srcY[r] * fy, width: art.width * fx, height: art.height * fy, ...pixelImageStyle }}
                contentFit="fill"
              />
            </View>
          );
        }),
      )}
      {children}
    </View>
  );
}

// 해안 '잔잔한 물가 + 흰 거품 조금' (2026-12-01).
// 그림 규칙은 together/prototype/dot-animator/tools/shore_v4.py 의 lap_tile(foam=True) 그대로이고,
// together/prototype/shore-lap-app/bake.py 가 섬 단계마다 굽는다:
//   · stageN-lap-map.png: 섬 그림보다 사방 SHORE_LAP_PAD 픽셀 큰 지도. R = 해안을 따라 잰 자리(0~127), G = 줄(0~31), A = 그리는 칸
//   · lap-atlas.png: 32장을 위아래로 이은 그림 (128 × 1024). t 장의 줄 r = y (t × 32 + r)
// 폰 웹뷰는 Canvas 렌더러라 셰이더를 못 쓰므로, 장이 바뀔 때마다 그리는 칸만 골라 캔버스 한 장에 찍는다 (9천 칸 정도).
import type Phaser from 'phaser';

export const SHORE_LAP_PAD = 8;
const ATLAS_W = 128;
const ROWS = 32;

/** 불러 둔 그림의 픽셀을 읽는다 */
export function readPixels(scene: Phaser.Scene, key: string): ImageData | null {
  if (!scene.textures.exists(key)) return null;
  const src = scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(src, 0, 0);
  return ctx.getImageData(0, 0, src.width, src.height);
}

export class ShoreLap {
  readonly width: number;
  readonly height: number;
  /** 찍은 결과 (putImageData 로 캔버스에 올린다) */
  readonly image: ImageData;
  private readonly out: Uint32Array;
  private readonly atlas: Uint32Array;
  /** 그리는 칸의 결과 위치 */
  private readonly dst: Int32Array;
  /** 그 칸이 한 장 안에서 가져올 위치 (줄 × 128 + 자리) */
  private readonly src: Int32Array;

  constructor(map: ImageData, atlas: ImageData) {
    this.width = map.width;
    this.height = map.height;
    this.image = new ImageData(map.width, map.height);
    this.out = new Uint32Array(this.image.data.buffer);
    this.atlas = new Uint32Array(atlas.data.buffer.slice(0));
    const m = map.data;
    let count = 0;
    for (let i = 3; i < m.length; i += 4) if (m[i] > 0) count += 1;
    this.dst = new Int32Array(count);
    this.src = new Int32Array(count);
    let k = 0;
    for (let p = 0; p < map.width * map.height; p += 1) {
      if (m[p * 4 + 3] === 0) continue;
      this.dst[k] = p;
      this.src[k] = m[p * 4 + 1] * ATLAS_W + m[p * 4];
      k += 1;
    }
  }

  /** frame 장(0~31)을 image 에 찍는다 */
  draw(frame: number) {
    const base = (((frame % ROWS) + ROWS) % ROWS) * ROWS * ATLAS_W;
    const { out, atlas, dst, src } = this;
    for (let i = 0; i < dst.length; i += 1) out[dst[i]] = atlas[base + src[i]];
  }
}

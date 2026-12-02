// 섬 화면 한 장. RN판(BeachHome · BeachPlay · IslandCamera · VolcanoGas)을 같은 좌표·같은 시간으로 옮겼다.
// 좌표 단위는 RN 화면 dp. 카메라 배율에 기기 픽셀 비율(dpr)을 곱해서, 1dp = 도트 1칸이 기기 픽셀 정수배로 그려지게 한다.
import Phaser from 'phaser';

import { cellBox, cellOnLand } from '@/constants/island-cells';
import { nearestWalkPoint } from '@/constants/island-terrain';
import { toIslandStage, type IslandStageId } from '@/constants/island-stages';
import { ISLAND_ZONES, getIslandStage } from '@/constants/island-zones';
import { COLOR, PATTERNS } from '@/constants/pixel-patterns';
import { pixel } from '@/constants/pixel-theme';

import {
  ANIM_URLS,
  ANIMS,
  ASH,
  VOLCANO_ERUPT,
  VOLCANO_REST,
  anim,
  panicAttach,
  panicRun,
  panicStartle,
  type PanicFx,
  type PanicStage,
} from './anims';
import { embedded, listen, send, type GameState, type ToGame, type ZoneBoxes } from './bridge';
import {
  CELL,
  FOREST_FRAME,
  setDecorBlocks,
  SEA_PLAIN_COLOR,
  SHORE_FOAM,
  SHORE_TUCK,
  SOFT_SHORE_SHEET,
  VOLCANO_SLOT_H,
  VOLCANO_SLOT_W,
  shoreCells,
  stageArt,
  volcanoSlot,
  zoneFrame,
  type WorldBox,
} from './shape';
import { ForestExplore } from './forestExplore';
import {
  FOREST_EXPLORE_CANVAS,
  createForestExplore,
  forestExploreCharacter,
  forestExploreOrigin,
  forestUrl,
} from './forestExploreBundle';
import {
  MAX_TICK_MS,
  advance,
  createEngine,
  currentLift,
  stageIdFor,
  startRest,
  type Engine,
  type Planner,
} from './creature';
import { MOTION_RULES, MOTION_SEQ, type MotionStageId } from './motion';
import { Player } from './player';
import { SeaClock, waveLag } from './seaClock';
import { readPixels, SHORE_LAP_PAD, ShoreLap } from './shoreLap';
import { crossesVolcano, keepOnLand, onAllowed, settleOnLand, shiftEngine, walkSetup, type WalkSetup } from './walker';

import eggUrl from '../assets/island-v3/gyulsae-egg.png';
import youngUrl from '../assets/island-v3/gyulsae-young.png';
import adultUrl from '../assets/island-v3/gyulsae-adult.png';
import seaPlainUrl from '../assets/island-v3/sea-plain.png';
import stage1Url from '../assets/island-v3/stage1.png';
import stage2Url from '../assets/island-v3/stage2.png';
import stage3Url from '../assets/island-v3/stage3.png';
import seaShoreSoftUrl from '../assets/tiles-v2/sea-shore-soft.png';
import lapAtlasUrl from '../assets/shore/lap-atlas.png';
import lapMap1Url from '../assets/shore/stage1-lap-map.png';
import lapMap2Url from '../assets/shore/stage2-lap-map.png';
import lapMap3Url from '../assets/shore/stage3-lap-map.png';

/** 지수 님 모션 시트 (assets/motion/sheets 를 1/8 로 줄인 32px 칸). 키 = 파일 이름 */
const motionUrls = import.meta.glob('../assets/motion/*.png', { eager: true, import: 'default' }) as Record<string, string>;

const stageUrls: Record<IslandStageId, string> = { 1: stage1Url, 2: stage2Url, 3: stage3Url };
/** 해안 '잔잔한 물가 + 흰 거품 조금' 지도 (shoreLap.ts) */
const lapMapUrls: Record<IslandStageId, string> = { 1: lapMap1Url, 2: lapMap2Url, 3: lapMap3Url };

const shopUrls = import.meta.glob('../assets/shop/*.png', { eager: true, import: 'default' }) as Record<string, string>;
const wearUrls = import.meta.glob('../assets/wear/*.png', { eager: true, import: 'default' }) as Record<string, string>;
type WearOffsetData = Record<string, [number, number][]> & {
  face?: Record<string, ([number, number] | null)[]>;
  hip?: Record<string, [number, number][]>;
};
const wearOffsetFiles = import.meta.glob('../assets/wear-offsets.json', { eager: true, import: 'default' }) as Record<string, WearOffsetData>;
const WEAR_OFFSETS: WearOffsetData = Object.values(wearOffsetFiles)[0] ?? {};
const FACE_OFFSETS = WEAR_OFFSETS.face ?? {};
const HIP_OFFSETS = WEAR_OFFSETS.hip ?? {};
const FACE_TRACK_ANIMS = new Set(Object.keys(FACE_OFFSETS));

// ------------------------------------------------------------------ 카메라 (island-camera.tsx)
const MIN_ZOOM = 0.62;
/** 깊은 바다를 까는 판 한 장 크기 (px). 32 의 배수, 폰 최대 텍스처(4096) 안 */
const SEA_BLOCK_PX = 1024;
const MAX_ZOOM = 2.8;
const PAN_START = 12;
const HOME = { width: 390, height: 844, centerX: 204, centerY: 488, tile: 40, spanX: 340, spanY: 552 };

function clampPan(zoom: number, x: number, y: number, width: number, height: number) {
  const span = Math.abs(zoom - 1);
  const maxX = (span * width) / 2 + width * 0.1;
  const maxY = (span * height) / 2 + height * 0.1;
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(-maxY, y)),
  };
}

const DEFAULT_STATE: GameState = {
  zones: ['core'],
  growing: null,
  level: 3,
  factor: 1,
  placed: [],
  lastPlaced: null,
  placing: false,
  petOpen: false,
  locked: false,
  noticeEgg: false,
  explore: null,
};

const WEAR_STAGE: Record<MotionStageId, string> = { egg: 'egg', juvenile: 'young', adult: 'adult' };

const hexCache = new Map<string, number>();
/** '#RRGGBB' → 숫자. 용암처럼 매 프레임 쓰는 색은 한 번만 바꾼다 */
const hex = (color: string) => {
  let v = hexCache.get(color);
  if (v === undefined) {
    v = Phaser.Display.Color.HexStringToColor(color).color;
    hexCache.set(color, v);
  }
  return v;
};

/** 숲 그림과 같은 월드 좌표. 카메라가 움직여도 숲과 한 덩어리로 움직인다 */
const EXPLORE_BAR_W = 124;
const EXPLORE_BAR_H = 10;
const EXPLORE_BAR_BORDER = 2;

/** constants/explore.ts formatExploreRemain 과 같다. 게임 번들이 expo 모듈을 끌지 않게 여기 둔다 */
function formatExploreRemain(ms: number): string {
  const totalSec = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
const SWAP_WAIT_MS = 1500;
/** 숲 탐험에서 돌아온 고치가 나타나는 시간 */
const CREATURE_FADE_MS = 300;
const PANIC_RADIUS = 2.2 * CELL;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

type AshSpan = { a: number; b: number; lo: boolean; hi: boolean; c: number; full: boolean };
type AshRun = [number, number, number, number];

const ASH_FULL = new Set([0, 32]);

const ashRuns = (spans: AshSpan[], edge: number, inner: (cs: number[]) => number) => {
  const out: AshRun[] = [];
  const sorted = [...spans].sort((p, q) => p.a - q.a);
  let cur: { b: number; ia: number; ib: number; cs: number[]; n: number; full: number } | null = null;
  const push = (r: NonNullable<typeof cur>) => {
    if (r.full > 0) out.push([r.ia, r.ib, r.full === r.n ? inner(r.cs) : edge, r.full / r.n]);
  };
  for (const sp of sorted) {
    const inset = (sp.b - sp.a) * 0.2;
    const ia = sp.lo ? -Infinity : sp.a + inset;
    const ib = sp.hi ? Infinity : sp.b - inset;
    if (cur && sp.a <= cur.b) {
      if (sp.b > cur.b) {
        cur.b = sp.b;
        cur.ib = ib;
      } else if (ib === Infinity) cur.ib = ib;
      if (ia === -Infinity) cur.ia = ia;
      if (sp.full) cur.cs.push(sp.c);
      cur.n += 1;
      cur.full += sp.full ? 1 : 0;
    } else {
      if (cur) push(cur);
      cur = { b: sp.b, ia, ib, cs: sp.full ? [sp.c] : [], n: 1, full: sp.full ? 1 : 0 };
    }
  }
  if (cur) push(cur);
  return out;
};

const ASH_RUNS = ASH.frames.map((items) => {
  const [bx0, by0, bx1, by1] = ASH.box;
  const top: AshSpan[] = [];
  const bottom: AshSpan[] = [];
  const left: AshSpan[] = [];
  const right: AshSpan[] = [];
  for (const [name, f, x, y] of items) {
    const full = ASH_FULL.has(f);
    const a = anim(name);
    const x1 = x + a.frameWidth;
    const y1 = y + a.frameHeight;
    const mx = x + a.frameWidth / 2;
    const my = y + a.frameHeight / 2;
    const l = x <= bx0;
    const r = x1 >= bx1;
    const t = y <= by0;
    const b = y1 >= by1;
    if (t) top.push({ a: x, b: x1, lo: l, hi: r, c: my, full });
    if (b) bottom.push({ a: x, b: x1, lo: l, hi: r, c: my, full });
    if (l) left.push({ a: y, b: y1, lo: t, hi: b, c: mx, full });
    if (r) right.push({ a: y, b: y1, lo: t, hi: b, c: mx, full });
  }
  return {
    top: ashRuns(top, by0, (cs) => Math.max(by0, Math.min(...cs))),
    bottom: ashRuns(bottom, by1, (cs) => Math.min(by1, Math.max(...cs))),
    left: ashRuns(left, bx0, (cs) => Math.max(bx0, Math.min(...cs))),
    right: ashRuns(right, bx1, (cs) => Math.min(bx1, Math.max(...cs))),
  };
});

type Point = { x: number; y: number };

type PanicActor = {
  stage: PanicStage;
  x: number;
  y: number;
  home: Point;
  facing: number;
  wantFacing: number;
  target: Point | null;
  retarget: number;
  sweatIn: number;
  bangIn: number;
  delay: number;
  mode: 'startle' | 'run';
  src: string;
  player: Player;
  fx: { k: PanicFx; pl: Player }[];
};

type Expand = {
  t: number;
  volcano: boolean;
  calm: boolean;
  fog: boolean;
  reveal: boolean;
  pending: boolean;
  held: number;
  swapped: boolean;
};

/** 알 반짝 십자 자리 (알 그림 32칸 기준, 십자 가운데 칸). 알 머리 위는 말풍선 자리라 비움 */
const NOTICE_SPARKS = [
  { x: 4, y: 10 },
  { x: 27, y: 7 },
  { x: 7, y: 26 },
  { x: 29, y: 23 },
] as const;

export class IslandScene extends Phaser.Scene {
  private dpr = 1;
  private W = 0;
  private H = 0;
  private state: GameState = DEFAULT_STATE;
  /** RN 이 첫 상태를 보내기 전에는 섬을 숨긴다 (기본값 섬이 잠깐 보였다 바뀌지 않게) */
  private gotState = false;

  private worldCam!: Phaser.Cameras.Scene2D.Camera;
  private fixedCam!: Phaser.Cameras.Scene2D.Camera;
  private world!: Phaser.GameObjects.Container;
  private overlay!: Phaser.GameObjects.Container;

  private sea!: Phaser.GameObjects.Container;
  private seaClock = new SeaClock();
  private centerCol = 0;
  private seaKey = '';
  private stage: IslandStageId = 1;
  private water!: Phaser.GameObjects.Container;
  private rampBlocks: { img: Phaser.GameObjects.Image; lag: number }[] = [];
  /** 해안 물가·거품 층 (섬 그림 위, 사방 SHORE_LAP_PAD 넓게) */
  private lapImg!: Phaser.GameObjects.Image;
  private lap: ShoreLap | null = null;
  private lapKey = '';
  private lapAtlas: ImageData | null = null;
  private quake!: Phaser.GameObjects.Container;
  private terrain!: Phaser.GameObjects.Image;
  private forest!: Phaser.GameObjects.Container;
  private volcano!: Phaser.GameObjects.Sprite;
  private volcKey = VOLCANO_REST;
  private volcP = new Player(anim(VOLCANO_REST));
  private decor!: Phaser.GameObjects.Container;
  private creature!: Phaser.GameObjects.Container;
  private creatureBody!: Phaser.GameObjects.Image;
  private creatureShadow!: Phaser.GameObjects.Image;
  private wearBack!: Phaser.GameObjects.Container;
  private wearFront!: Phaser.GameObjects.Container;
  private wearKey = '';
  /** 온보딩: 알을 가리키는 픽셀 느낌표·반짝이 */
  private notice!: Phaser.GameObjects.Container;
  private noticeBubble!: Phaser.GameObjects.Image;
  private noticeBang!: Phaser.GameObjects.Image;
  private noticeSparks: Phaser.GameObjects.Image[] = [];
  private explore!: Phaser.GameObjects.Container;
  /** 탐험 시간 바. 숲 월드 좌표에 붙여 축소·이동과 같이 움직인다 */
  private exploreTimer!: Phaser.GameObjects.Container;
  private exploreTimerFill!: Phaser.GameObjects.Graphics;
  private exploreTimerLabel!: Phaser.GameObjects.Text;
  private exploreTimerKey = '';
  private panicFx!: Phaser.GameObjects.Container;
  private ashLayer!: Phaser.GameObjects.Container;
  private ashSolid!: Phaser.GameObjects.Rectangle;
  private ashEdge!: Phaser.GameObjects.Graphics;
  private ashPool: Phaser.GameObjects.Sprite[] = [];
  /** 걷힘 말미에 timeline 이 비어도 마지막 장을 페이드아웃하기 위해 보관 */
  private ashLastItems: [string, number, number, number][] = [];

  private cam = { z: 1, x: 0, y: 0 };
  private camSentAt = 0;
  private camDirty = false;

  private terrainKey = '';
  private decorKey = '';

  private ex: Expand | null = null;
  private panic: PanicActor | null = null;

  // 귤새 (모션 엔진: creature.ts)
  private walk = {
    engine: null as Engine | null,
    points: [] as { x: number; y: number }[],
    pointsKey: '',
    plan: undefined as Planner | undefined,
    setup: null as WalkSetup | null,
    size: 36,
    shown: 32,
    unit: 36 / 32,
  };

  // 입력
  private gesture = {
    pinching: false,
    pinchDist: 1,
    pinchZoom: 1,
    panning: false,
    downX: 0,
    downY: 0,
    startX: 0,
    startY: 0,
    moved: false,
  };

  // 게임 FPS 보고
  private fps = { frames: 0, dur: 0, maxGap: 0, long: 0 };

  constructor() {
    super('island');
  }

  preload() {
    for (const [path, url] of Object.entries(motionUrls)) {
      const name = /([\w-]+)\.png$/.exec(path)?.[1];
      if (name) this.load.spritesheet(name, url, { frameWidth: 32, frameHeight: 32 });
    }
    for (const [path, url] of Object.entries(ANIM_URLS)) {
      const m = /anims\/([\w-]+)\/(sheet|shadow)\.png$/.exec(path);
      const a = m ? ANIMS[m[1]] : undefined;
      if (!m || !a) continue;
      this.load.spritesheet(m[2] === 'sheet' ? a.id : `${a.id}-shadow`, url, {
        frameWidth: a.frameWidth,
        frameHeight: a.frameHeight,
      });
    }
    this.load.spritesheet('tile-sea-shore-soft', seaShoreSoftUrl, { frameWidth: 32, frameHeight: 32 });
    this.load.image('shore-lap-atlas', lapAtlasUrl);
    for (const [id, url] of Object.entries(lapMapUrls)) this.load.image(`shore-lap-map${id}`, url);
    this.load.image('v3-sea-plain', seaPlainUrl);
    for (const [id, url] of Object.entries(stageUrls)) this.load.image(`v3-stage${id}`, url);
    this.load.image('gyulsae-egg', eggUrl);
    this.load.image('gyulsae-young', youngUrl);
    this.load.image('gyulsae-adult', adultUrl);
    this.load.image('forest-bundle', forestUrl);
    for (const [path, url] of Object.entries(shopUrls)) {
      const m = /shop\/([\w-]+)\.png$/.exec(path);
      if (m) this.load.image(`shop-${m[1]}`, url);
    }
    for (const [path, url] of Object.entries(wearUrls)) {
      const m = /wear\/([\w-]+)\.png$/.exec(path);
      if (m) this.load.image(`wear-${m[1]}`, url);
    }
  }

  create() {
    this.dpr = this.registry.get('dpr') ?? 1;
    this.W = this.scale.width / this.dpr;
    this.H = this.scale.height / this.dpr;

    this.makeDotTextures();
    if (this.textures.exists('forest-bundle')) {
      this.textures.get('forest-bundle').setFilter(Phaser.Textures.FilterMode.NEAREST);
    }

    // 층: 섬 세계(바다 포함, 확대·이동) → 화산재(화면 고정)
    // 바다도 섬과 같은 세계에 둔다. 끌거나 확대하면 바다와 섬이 한 화면처럼 같이 움직인다.
    this.world = this.add.container(0, 0);
    this.overlay = this.add.container(0, 0);

    this.sea = this.add.container(0, 0);
    this.layoutSea();

    this.quake = this.add.container(0, 0);
    // 얕은 물(3단계 색 블록·디더링 점·반짝이)과 남쪽 해안 파도 띠. 땅 아래에 깔리고 땅과 같이 흔들린다
    this.water = this.add.container(0, 0);
    this.terrain = this.add.image(0, 0, '__DEFAULT').setOrigin(0).setVisible(false);
    // 해안 물가·거품: 섬 그림 바로 위 (물가선이 모래 쪽 1칸까지 올라와서 땅보다 위에 둔다)
    this.lapImg = this.add.image(-SHORE_LAP_PAD, -SHORE_LAP_PAD, '__DEFAULT').setOrigin(0).setVisible(false);
    this.forest = this.add.container(0, 0);
    this.volcano = this.add.sprite(0, 0, VOLCANO_REST, 0).setOrigin(0, 1);
    this.quake.add([this.terrain, this.lapImg, this.water, this.forest, this.volcano]);

    this.decor = this.add.container(0, 0);
    this.creature = this.add.container(0, 0);
    this.creatureShadow = this.add.image(0, 0, 'juvenile-idle-shadow', 0);
    this.creatureBody = this.add.image(0, 0, 'juvenile-idle', 0);
    this.wearBack = this.add.container(0, 0);
    this.wearFront = this.add.container(0, 0);
    this.creature.add([this.creatureShadow, this.wearBack, this.creatureBody, this.wearFront]);
    this.creature.setVisible(false);
    this.buildNoticeMarks();
    this.explore = this.add.container(0, 0).setVisible(false);
    this.panicFx = this.add.container(0, 0);
    this.ashSolid = this.add.rectangle(0, 0, 1, 1, hex(ASH.solid.color)).setOrigin(0).setVisible(false);
    this.ashEdge = this.add.graphics().setVisible(false);
    this.ashLayer = this.add.container(0, 0, [this.ashSolid, this.ashEdge]);
    // 깊은 바다는 흔들림(quake) 밖에 둔다. 원래도 깊은 바다는 안 흔들렸다.
    this.world.add([this.sea, this.quake, this.decor, this.creature, this.panicFx, this.notice, this.explore, this.ashLayer]);
    this.buildExploreTimer();

    // 카메라: main = 배경색만(고정), worldCam = 바다+섬(확대·이동)
    // 화산재는 world(ashLayer)에 있어서 fixedCam 은 끈다.
    // Expo Go WebView 에서 빈 fixedCam 이 위에 그려지면 섬이 통째로 안 보인다.
    const main = this.cameras.main;
    main.setBackgroundColor(SEA_PLAIN_COLOR);
    this.worldCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.fixedCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    main.ignore([this.world, this.overlay]);
    this.worldCam.ignore([this.overlay]);
    this.fixedCam.setVisible(false);
    for (const c of [main, this.worldCam, this.fixedCam]) c.setRoundPixels(false);
    this.applyFixedCams();
    this.applyCamera(true);

    this.setupInput();
    this.scale.on('resize', () => this.onResize());

    listen((msg) => this.onMessage(msg));
    // RN 웹뷰는 첫 state 가 오기 전엔 숨긴다. state 가 안 오면 섬이 영구히 안 보이므로 짧게 기다린다.
    this.world.setVisible(!embedded);
    this.applyState(this.state, true);
    send({ type: 'ready' });
    if (embedded) {
      this.time.delayedCall(2000, () => {
        // state 핸드셰이크가 막혀도 섬만은 보이게 (gotState 는 건드리지 않음)
        if (!this.gotState) this.world.setVisible(true);
      });
    }

    (window as unknown as { __island?: IslandScene }).__island = this;
  }

  /**
   * 깊은 바다를 화면보다 넓게 깐다. 가장 작게 축소(0.62)하고 끝까지 끌어도 빈 곳이 안 보이게
   * 화면 크기의 -1.2배 ~ +2.2배를 덮는다. 바다는 섬과 같은 세계에 있어서 끌거나 확대하면 같이 움직인다.
   * 칸마다 시간차(waveLag)가 다르고 세로로는 같으므로, 한 줄을 캔버스에 그려 세로로 반복해 깐다.
   */
  private layoutSea() {
    const art = stageArt(this.stage);
    this.centerCol = Math.floor(art.cols / 2);
    const reach = Math.ceil((3 * Math.max(this.W, this.H)) / (this.baseDp() * MIN_ZOOM) / CELL) * CELL;
    const x0 = Math.floor((art.width / 2 - reach) / CELL) * CELL;
    const y0 = Math.floor((art.height / 2 - reach) / CELL) * CELL;
    const x1 = Math.ceil((art.width / 2 + reach) / CELL) * CELL;
    const y1 = Math.ceil((art.height / 2 + reach) / CELL) * CELL;
    // 같은 범위면 다시 깔지 않는다
    const key = `${x0},${y0},${x1},${y1}`;
    if (key === this.seaKey && this.sea.list.length) return;
    this.seaKey = key;
    // 예전엔 이 범위를 tileSprite 한 장으로 깔았는데, Phaser 가 범위 전체 크기 캔버스(폰에서 약 11500×11500px,
    // 메모리 500MB 넘음)를 새로 만들어 첫 화면·섬 넓히기·화면 회전 때마다 0.25초 넘게 멈췄다.
    // 이제 바다 타일을 한 번만 1024px 판으로 구워 두고, 그 판을 바둑판처럼 깐다 (폰에서 144장 정도).
    const block = this.ensureSeaBlock();
    this.sea.removeAll(true);
    if (!block) return;
    for (let y = y0; y < y1; y += SEA_BLOCK_PX) {
      for (let x = x0; x < x1; x += SEA_BLOCK_PX) {
        const w = Math.min(SEA_BLOCK_PX, x1 - x);
        const h = Math.min(SEA_BLOCK_PX, y1 - y);
        const img = this.add.image(x, y, block).setOrigin(0);
        if (w < SEA_BLOCK_PX || h < SEA_BLOCK_PX) img.setCrop(0, 0, w, h);
        this.sea.add(img);
      }
    }
  }

  /** 32px 바다 타일을 SEA_BLOCK_PX 크기 판 하나로 한 번만 구워 둔다 */
  private ensureSeaBlock(): string | null {
    const key = 'v3-sea-block';
    if (this.textures.exists(key)) return key;
    if (!this.textures.exists('v3-sea-plain')) return null;
    const src = this.textures.get('v3-sea-plain').getSourceImage() as CanvasImageSource;
    const tex = this.textures.createCanvas(key, SEA_BLOCK_PX, SEA_BLOCK_PX);
    const ctx = tex?.getContext();
    if (!tex || !ctx) return null;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < SEA_BLOCK_PX; y += CELL) {
      for (let x = 0; x < SEA_BLOCK_PX; x += CELL) ctx.drawImage(src, x, y);
    }
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return key;
  }

  private stepWater() {
    for (const b of this.rampBlocks) b.img.setFrame(this.seaClock.shown(b.lag));
    this.drawLap();
  }

  // ------------------------------------------------------------------ 텍스처
  private makeDotTextures() {
    for (const [id, rows] of Object.entries(PATTERNS)) {
      const cols = Math.max(...rows.map((r) => r.length));
      const tex = this.textures.createCanvas(`dot-${id}`, cols, rows.length);
      if (!tex) continue;
      const ctx = tex.getContext();
      rows.forEach((row, y) => {
        row.split('').forEach((ch, x) => {
          if (ch === '.') return;
          ctx.fillStyle = COLOR[ch] ?? pixel.ink;
          ctx.fillRect(x, y, 1, 1);
        });
      });
      tex.refresh();
    }
  }

  // ------------------------------------------------------------------ 카메라
  private applyFixedCams() {
    for (const c of [this.cameras.main, this.fixedCam]) {
      c.setSize(this.scale.width, this.scale.height);
      c.setZoom(this.dpr);
      c.centerOn(this.W / 2, this.H / 2);
    }
    this.worldCam.setSize(this.scale.width, this.scale.height);
  }

  private baseDp() {
    const art = stageArt(this.stage);
    const fx = this.W / HOME.width;
    const fy = this.H / HOME.height;
    const tile = Math.min(HOME.tile * Math.min(fx, fy), (HOME.spanX * fx) / art.cols, (HOME.spanY * fy) / art.rows);
    return tile / CELL;
  }

  private viewZoom() {
    return Math.max(1, Math.round(this.dpr * this.baseDp() * this.cam.z * CELL)) / CELL;
  }

  private ashOffset() {
    const slot = volcanoSlot(this.stage);
    return { x: slot.x - ASH.origin[0] * CELL, y: slot.y - ASH.origin[1] * CELL };
  }

  private shownZoom() {
    return this.viewZoom() / this.dpr;
  }

  private viewCenter() {
    const art = stageArt(this.stage);
    const zd = this.shownZoom();
    // 웰컴(center): 가로만 화면 가운데 (세로까지 가운데면 섬이 올라가 로고와 겹친다). 홈: HUD·나침반 자리를 피한 HOME.centerX (오른쪽으로 조금 치우침)
    const sx0 = this.state.center ? this.W / 2 : (this.W * HOME.centerX) / HOME.width;
    const sy0 = (this.H * HOME.centerY) / HOME.height;
    return {
      cx: art.width / 2 + (this.W / 2 - sx0 - this.cam.x) / zd,
      cy: art.height / 2 + (this.H / 2 - sy0 - this.cam.y) / zd,
    };
  }

  private snap(v: number) {
    const z = this.worldCam.zoom;
    return Math.round(v * z) / z;
  }

  private applyCamera(force = false) {
    const { cx, cy } = this.viewCenter();
    const Z = this.viewZoom();
    const Wd = this.scale.width;
    const Hd = this.scale.height;
    const qx = Math.round(cx * Z - Wd / 2);
    const qy = Math.round(cy * Z - Hd / 2);
    this.worldCam.setZoom(Z);
    this.worldCam.setScroll((qx + Wd / 2) / Z - Wd / 2, (qy + Hd / 2) / Z - Hd / 2);
    this.camDirty = true;
    if (force) this.flushCamera(true);
  }

  private flushCamera(force = false) {
    const now = this.time.now;
    if (!this.camDirty || (!force && now - this.camSentAt < 60)) return;
    this.camDirty = false;
    this.camSentAt = now;
    const zd = this.shownZoom();
    const { cx, cy } = this.viewCenter();
    send({
      type: 'camera',
      zoom: zd,
      x: (this.W / 2 - cx) * zd,
      y: (this.H / 2 - cy) * zd,
      w: this.W,
      h: this.H,
      zones: this.zoneBoxes(),
    });
  }

  private zoneBoxes(): ZoneBoxes {
    const boxes: ZoneBoxes = {};
    for (const zone of ISLAND_ZONES) boxes[zone.id] = zoneFrame(this.stage, zone.id);
    return boxes;
  }

  private onResize() {
    const W = this.scale.width / this.dpr;
    const H = this.scale.height / this.dpr;
    if (Math.abs(W - this.W) < 0.5 && Math.abs(H - this.H) < 0.5) return;
    this.W = W;
    this.H = H;
    this.layoutSea();
    this.applyFixedCams();
    this.applyCamera(true);
    this.flushCamera(true);
    this.terrainKey = '';
    this.decorKey = '';
    this.walk.pointsKey = '';
    this.applyState(this.state, true);
  }

  // ------------------------------------------------------------------ 입력 (핀치·이동·탭)
  private inputBlocked() {
    return Boolean(this.ex);
  }

  private setupInput() {
    this.input.addPointer(2);
    const g = this.gesture;
    const active = () => this.input.manager.pointers.filter((p) => p.isDown);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const downs = active();
      if (downs.length >= 2) {
        const [a, b] = downs;
        g.pinching = true;
        g.panning = false;
        g.moved = true;
        g.pinchDist = Math.max(1, Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y));
        g.pinchZoom = this.cam.z;
        return;
      }
      g.downX = p.x;
      g.downY = p.y;
      g.startX = this.cam.x;
      g.startY = this.cam.y;
      g.panning = false;
      g.moved = false;
    });

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      const downs = active();
      if (downs.length >= 2 && g.pinching) {
        if (this.state.locked || this.inputBlocked()) return;
        const [a, b] = downs;
        const dist = Math.max(1, Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y));
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (g.pinchZoom * dist) / g.pinchDist));
        const c = clampPan(next, this.cam.x, this.cam.y, this.W, this.H);
        this.cam = { z: next, x: c.x, y: c.y };
        this.applyCamera();
        return;
      }
      if (g.pinching) return;
      const dx = (p.x - g.downX) / this.dpr;
      const dy = (p.y - g.downY) / this.dpr;
      if (!g.panning && Math.hypot(dx, dy) >= PAN_START) {
        g.panning = true;
        g.moved = true;
      }
      if (!g.panning || this.state.locked || this.inputBlocked()) return;
      const c = clampPan(this.cam.z, g.startX + dx, g.startY + dy, this.W, this.H);
      this.cam = { z: this.cam.z, x: c.x, y: c.y };
      this.applyCamera();
    });

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const left = active().length;
      if (g.pinching) {
        if (left === 0) g.pinching = false;
        return;
      }
      if (!g.moved && !this.inputBlocked()) this.onTap(p);
      g.panning = false;
    });

    // 웹: 마우스 휠로 확대 (island-camera.tsx 웹 처리와 같다)
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      if (this.state.locked || this.inputBlocked()) return;
      const dir = dy > 0 ? -1 : 1;
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.cam.z + dir * 0.08));
      const c = clampPan(next, this.cam.x, this.cam.y, this.W, this.H);
      this.cam = { z: next, x: c.x, y: c.y };
      this.applyCamera();
    });
  }

  private onTap(p: Phaser.Input.Pointer) {
    const w = this.worldCam.getWorldPoint(p.x, p.y);
    const slot = volcanoSlot(this.stage);
    if (
      !this.state.locked &&
      w.x >= slot.x &&
      w.x < slot.x + VOLCANO_SLOT_W &&
      w.y >= slot.y &&
      w.y < slot.y + VOLCANO_SLOT_H
    ) {
      this.eruptVolcano();
      return;
    }
    if (!this.creature.visible) return;
    const half = this.walk.size / 2;
    const cx = this.walk.engine?.x ?? this.creature.x;
    const cy = this.walk.engine?.y ?? this.creature.y;
    if (Math.abs(w.x - cx) <= half && Math.abs(w.y - cy) <= half) {
      send({ type: 'tapCreature' });
    }
  }

  // ------------------------------------------------------------------ RN 메시지
  private onMessage(msg: ToGame) {
    if (msg.type === 'state') {
      const { type: _type, ...next } = msg;
      if (!this.gotState) {
        // 기본값으로 만든 귤새를 버리고 진짜 첫 상태의 첫 점에서 시작한다 (RN 처럼)
        this.walk.engine = null;
        this.walk.pointsKey = '';
      }
      this.applyState(next);
      if (!this.gotState) {
        this.gotState = true;
        this.world.setVisible(true);
      }
    } else if (msg.type === 'erupt') {
      this.startExpand();
    } else if (msg.type === 'camera-reset') {
      this.cam = { z: 1, x: 0, y: 0 };
      this.applyCamera(true);
    } else if (msg.type === 'pause') {
      // 가려진 섬은 그리지 않는다. 걷기·봉그깅 같은 화면 뒤에서 섬이 계속 60fps 로 돌던 것을 멈춘다
      if (msg.paused) this.game.loop.sleep();
      else this.game.loop.wake();
    }
  }

  private applyState(next: GameState, force = false) {
    const centerChanged = Boolean(next.center) !== Boolean(this.state.center);
    this.state = next;
    if (centerChanged) this.applyCamera(true);
    const hold = Boolean(this.ex && !this.ex.swapped);
    const tKey = JSON.stringify([this.W, this.H, next.zones, next.growing]);
    if (hold && this.ex && tKey !== this.terrainKey) this.ex.pending = true;
    if (!hold && (force || tKey !== this.terrainKey)) {
      this.terrainKey = tKey;
      this.buildTerrain();
    }
    const dKey = JSON.stringify([this.W, this.H, next.placed, next.lastPlaced, next.zones, next.growing, next.factor]);
    if (!hold && (force || dKey !== this.decorKey)) {
      this.decorKey = dKey;
      this.buildDecor();
    }
    this.updateWalkers();
    this.updateExplore();
    this.syncWear();
  }

  private syncWear() {
    const stage = WEAR_STAGE[stageIdFor(this.state.level)];
    const wear = this.state.wear ?? { back: [], front: [] };
    const key = JSON.stringify([stage, wear.back, wear.front]);
    if (key === this.wearKey) return;
    this.wearKey = key;
    const fill = (layer: Phaser.GameObjects.Container, items: string[]) => {
      layer.removeAll(true);
      for (const item of items) {
        if (stage === 'egg' && item === wear.face) continue;
        const tex = `wear-${item}-${stage}`;
        if (this.textures.exists(tex)) layer.add(this.add.image(0, 0, tex).setName(item));
      }
    };
    fill(this.wearBack, wear.back);
    fill(this.wearFront, wear.front);
  }

  private poseWear(flip: boolean, animId: string, frame: number) {
    const size = this.walk.shown;
    const unit = size / CELL;
    const [dx, dy] = WEAR_OFFSETS[animId]?.[frame] ?? [0, 0];
    const face = this.state.wear?.face;
    const seat = this.state.wear?.seat;
    const track = FACE_TRACK_ANIMS.has(animId);
    const faceAt = track ? (FACE_OFFSETS[animId]?.[frame] ?? null) : null;
    const hipAt = HIP_OFFSETS[animId]?.[frame] ?? [0, 0];
    for (const layer of [this.wearBack, this.wearFront]) {
      layer.x = (flip ? -dx : dx) * unit;
      layer.y = this.creatureBody.y + dy * unit;
      for (const img of layer.list as Phaser.GameObjects.Image[]) {
        img.setDisplaySize(size, size).setFlipX(flip);
        let at: [number, number] = [dx, dy];
        if (seat != null && img.name === seat) {
          at = hipAt;
        } else if (face != null && img.name === face && track) {
          if (!faceAt) {
            img.setVisible(false);
            continue;
          }
          at = faceAt;
        }
        img.setPosition((flip ? dx - at[0] : at[0] - dx) * unit, (at[1] - dy) * unit).setVisible(true);
      }
    }
  }
  // ------------------------------------------------------------------ 섬 땅 (BeachHome)
  private buildTerrain() {
    const next = toIslandStage(getIslandStage(this.state.zones));
    const prevStage = this.stage;
    if (next !== this.stage) {
      const [ax0, ay0] = stageArt(this.stage).volcanoAnchor;
      const [ax1, ay1] = stageArt(next).volcanoAnchor;
      if (this.walk.engine) shiftEngine(this.walk.engine, ax1 - ax0, ay1 - ay0);
      this.stage = next;
      this.cam = { z: 1, x: 0, y: 0 };
      this.layoutSea();
      this.applyCamera(true);
    }
    const key = `v3-stage${this.stage}`;
    if (this.textures.exists(key)) {
      this.terrain.setTexture(key).setPosition(0, 0).setAlpha(1).setScale(1).setVisible(true);
    } else if (this.textures.exists(`v3-stage${prevStage}`)) {
      // 새 장 텍스처가 아직이면 이전 섬을 유지 (바다만 보이는 깜빡임 방지)
      this.terrain.setTexture(`v3-stage${prevStage}`).setVisible(true);
    } else {
      this.terrain.setVisible(false);
    }
    this.buildShore();
    this.placeForest();
    this.placeVolcano();
  }

  /** 화산재 연출이 끝난 뒤 섬이 안 남는 경우 대비 */
  private restoreIslandView() {
    this.world.setVisible(true);
    this.ashLastItems = [];
    for (const s of this.ashPool) s.setVisible(false).setScale(1).setAlpha(1);
    this.ashSolid.setVisible(false).setAlpha(1);
    this.ashEdge.clear().setVisible(false).setAlpha(1);
    this.terrainKey = '';
    this.decorKey = '';
    this.applyState(this.state, true);
    this.applyCamera(true);
  }

  private placeForest() {
    this.forest.removeAll(true);
    // 탐험 애니 판이 실제로 떠 있을 때만 정적 숲을 숨긴다 (불러오는 중엔 숲을 그대로 보인다)
    this.forest.setVisible(this.stage === 3 && !this.explore.visible);
    if (this.stage !== 3) return;
    if (!this.textures.exists('forest-bundle')) return;
    const f = FOREST_FRAME;
    this.forest.add(
      this.add.image(f.x, f.y, 'forest-bundle').setOrigin(0).setDisplaySize(f.w, f.h).setName('forest-bundle'),
    );
  }

  private placeVolcano() {
    const slot = volcanoSlot(this.stage);
    this.volcano.setPosition(slot.x, slot.y + VOLCANO_SLOT_H);
  }

  /** 이 섬 단계의 해안 물가·거품 층을 준비한다 (단계마다 지도가 다르다) */
  private buildLap() {
    const mapKey = `shore-lap-map${this.stage}`;
    const canvasKey = `shore-lap-canvas${this.stage}`;
    if (this.lap && this.lapKey === canvasKey) return;
    this.lapAtlas ??= readPixels(this, 'shore-lap-atlas');
    const map = readPixels(this, mapKey);
    if (!this.lapAtlas || !map) {
      this.lapImg.setVisible(false);
      return;
    }
    const lap = new ShoreLap(map, this.lapAtlas);
    const tex = this.textures.exists(canvasKey)
      ? (this.textures.get(canvasKey) as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas(canvasKey, lap.width, lap.height);
    if (!tex) {
      this.lapImg.setVisible(false);
      return;
    }
    const prevKey = this.lapKey;
    this.lap = lap;
    this.lapKey = canvasKey;
    this.lapImg.setTexture(canvasKey).setPosition(-SHORE_LAP_PAD, -SHORE_LAP_PAD).setVisible(true);
    // 지난 단계 캔버스는 버린다 (그래픽 메모리 1장만)
    if (prevKey && prevKey !== canvasKey && this.textures.exists(prevKey)) this.textures.remove(prevKey);
    this.drawLap();
  }

  private drawLap() {
    if (!this.lap || !this.textures.exists(this.lapKey)) return;
    const tex = this.textures.get(this.lapKey) as Phaser.Textures.CanvasTexture;
    this.lap.draw(this.seaClock.frame);
    tex.getContext().putImageData(this.lap.image, 0, 0);
    tex.refresh();
  }

  private buildShore() {
    this.buildLap();
    this.tweens.killTweensOf(this.water.list);
    this.water.removeAll(true);
    this.rampBlocks = [];
    if (!SHORE_FOAM) return;
    const shoreKey = SOFT_SHORE_SHEET.body as unknown as string;
    for (const cell of shoreCells(this.stage)) {
      const lag = waveLag(cell.col, this.centerCol);
      const img = this.add.image(cell.col * CELL, cell.row * CELL - SHORE_TUCK, shoreKey, this.seaClock.shown(lag)).setOrigin(0);
      this.rampBlocks.push({ img, lag });
      this.water.add(img);
    }
    this.stepWater();
  }

  private setVolcano(key: string, loop: boolean) {
    this.volcKey = key;
    this.volcP = new Player(anim(key), loop);
    this.volcano.setTexture(key, 0);
  }

  private eruptVolcano() {
    if (this.ex || this.volcKey !== VOLCANO_REST) return;
    this.setVolcano(VOLCANO_ERUPT, false);
  }

  private stepVolcano(dt: number) {
    this.volcP.step(dt);
    if (this.volcP.done && !this.ex) this.setVolcano(VOLCANO_REST, true);
    this.volcano.setFrame(this.volcP.f);
  }

  private startExpand() {
    if (this.ex) return;
    this.ashLastItems = [];
    this.ex = { t: 0, volcano: false, calm: false, fog: false, reveal: false, pending: false, held: 0, swapped: false };
    this.startPanic();
    this.stepExpand(0);
  }

  private stepExpand(dt: number) {
    const ex = this.ex;
    if (!ex) return;
    const P = ASH.phases;
    ex.t += dt;
    if (!ex.volcano && ex.t >= ASH.volcano_start_ms) {
      ex.volcano = true;
      this.setVolcano(ASH.volcano, false);
    }
    if (!ex.calm && ex.t >= P.erupt) {
      ex.calm = true;
      send({ type: 'calm' });
    }
    if (!ex.fog && ex.t >= P.cover) {
      ex.fog = true;
      send({ type: 'fog' });
    }
    if (!ex.reveal && ex.t >= P.covered) {
      ex.reveal = true;
      send({ type: 'reveal' });
    }
    // 완전 덮임 뒤에 지형을 갈아끼운다. 교체가 끝나기 전엔 시간을 멈춰
    // 화산재 덮개를 유지한다 (안 그러면 바다만 보이는 ‘로딩’ 깜빡임이 난다).
    const swapAt = Math.max(ASH.swap_ms, ASH.solid.to_ms);
    if (!ex.swapped && ex.t >= swapAt) {
      if (!ex.pending && ex.held < SWAP_WAIT_MS) {
        ex.held += dt;
        ex.t = swapAt;
      } else {
        ex.swapped = true;
        this.stopPanic();
        this.applyState(this.state, true);
        this.applyCamera(true);
        // 새 지형이 한 프레임 그려진 뒤부터 걷히도록 짧게 덮개를 유지
        ex.t = swapAt;
        ex.held = SWAP_WAIT_MS;
      }
    }
    // 지형 교체 전에는 clear/done 으로 진행하지 않음
    if (!ex.swapped && ex.t > swapAt) ex.t = swapAt;
    if (ex.t >= P.done) {
      this.ex = null;
      this.restoreIslandView();
      this.sendAsh(this.time.now, 0, true);
      if (this.volcKey !== VOLCANO_REST) this.setVolcano(VOLCANO_REST, true);
      send({ type: 'done' });
      return;
    }
    try {
      this.drawAsh(ex.t, ex.swapped);
      this.sendAsh(this.time.now, this.ashLevel(ex.t, ex.swapped));
    } catch (err) {
      console.error(err);
      this.ex = null;
      this.restoreIslandView();
      this.sendAsh(this.time.now, 0, true);
      send({ type: 'done' });
    }
  }

  /** 화산 스프라이트 입구(월드). parent(quake) 변환까지 반영한다. */
  private ashEruptPivot() {
    const top = this.volcano.getTopCenter();
    return { x: top.x, y: top.y + 8 };
  }

  /** 타임라인에서 구름이 처음 뜨는 장의 중심 — 여기가 에셋상 퍼짐 시작점 */
  private ashLocalEruptPoint() {
    for (const frame of ASH.frames) {
      if (!frame.length) continue;
      let sx = 0;
      let sy = 0;
      for (const [name, , x, y] of frame) {
        const a = anim(name);
        sx += x + a.frameWidth / 2;
        sy += y + a.frameHeight / 2;
      }
      const n = frame.length;
      return { x: sx / n, y: sy / n };
    }
    return { x: ASH.origin[0] * CELL, y: ASH.origin[1] * CELL };
  }

  /**
   * 타임라인 로컬 → 월드.
   * expand 0: 첫 구름 군집이 화산 입구에 붙음 (오프셋 증폭 없음).
   * expand 1: 입구 기준으로 화면을 가득 채우게 퍼짐.
   */
  private ashViewFit(
    o: { x: number; y: number },
    vx0: number,
    vy0: number,
    vx1: number,
    vy1: number,
    expand: number,
  ) {
    const [bx0, by0, bx1, by1] = ASH.box;
    const localErupt = this.ashLocalEruptPoint();
    const assetEruptX = o.x + localErupt.x;
    const assetEruptY = o.y + localErupt.y;
    const pivot = this.ashEruptPivot();
    const reachX = Math.max(Math.abs(vx0 - pivot.x), Math.abs(vx1 - pivot.x));
    const reachY = Math.max(Math.abs(vy0 - pivot.y), Math.abs(vy1 - pivot.y));
    const boxReachX = Math.max(Math.abs(bx0 - localErupt.x), Math.abs(bx1 - localErupt.x));
    const boxReachY = Math.max(Math.abs(by0 - localErupt.y), Math.abs(by1 - localErupt.y));
    const fitFull = Math.max(reachX / Math.max(1, boxReachX), reachY / Math.max(1, boxReachY)) * 1.12;
    const e = Math.max(0, Math.min(1, expand));
    const fit = 1 + (fitFull - 1) * e;
    const spriteScale = Math.min(1 + (Math.min(fitFull, 1.85) - 1) * e, 1.85);
    const mapLocal = (localX: number, localY: number) => {
      const ax = o.x + localX;
      const ay = o.y + localY;
      return {
        x: pivot.x + (ax - assetEruptX) * fit,
        y: pivot.y + (ay - assetEruptY) * fit,
      };
    };
    return { fit, fitFull, spriteScale, mapLocal };
  }

  /**
   * timeline 한 장을 화면 전체에 맞게 늘린다.
   * - 애장(f)은 에셋 그대로
   * - 퍼짐 초반엔 화산 입구에서 시작하고, 가득 찰수록 화면을 채움
   */
  private layAshFill(
    items: [string, number, number, number][],
    o: { x: number; y: number },
    vx0: number,
    vy0: number,
    vx1: number,
    vy1: number,
    expand: number,
    clearing: boolean,
  ) {
    if (!items.length) return [] as { name: string; f: number; x: number; y: number; scale: number }[];
    const { fitFull, spriteScale, mapLocal } = this.ashViewFit(o, vx0, vy0, vx1, vy1, expand);
    const map = (name: string, f: number, x: number, y: number) => {
      const a = anim(name);
      const p = mapLocal(x + a.frameWidth / 2, y + a.frameHeight / 2);
      // 구름 중심이 매핑점을 따르게 (입구에 붙는 첫 군집이 맞음)
      return {
        name,
        f,
        x: p.x - (a.frameWidth * spriteScale) / 2,
        y: p.y - (a.frameHeight * spriteScale) / 2,
        scale: spriteScale,
      };
    };

    // 걷힐 땐 위성 구름을 빼서, 타임라인 흩어짐이 보이게 한다
    const pads: [number, number][] =
      !clearing && fitFull > 1.45 && expand > 0.55
        ? [
            [52, 0],
            [-52, 0],
            [0, 52],
            [0, -52],
            [52, 52],
            [-52, 52],
            [52, -52],
            [-52, -52],
          ]
        : !clearing && fitFull > 1.15 && expand > 0.55
          ? [
              [48, 0],
              [-48, 0],
              [0, 48],
              [0, -48],
            ]
          : [];

    const out: { name: string; f: number; x: number; y: number; scale: number }[] = [];
    for (const [name, f, x, y] of items) {
      out.push(map(name, f, x, y));
      for (const [ox, oy] of pads) out.push(map(name, f, x + ox, y + oy));
    }
    return out;
  }

  private drawAsh(t: number, swapped: boolean) {
    let acc = 0;
    let i = ASH.ms.length - 1;
    for (let k = 0; k < ASH.ms.length; k += 1) {
      acc += ASH.ms[k];
      if (t < acc) {
        i = k;
        break;
      }
    }
    const o = this.ashOffset();
    const rawItems = ASH.frames[i] ?? [];
    if (rawItems.length) this.ashLastItems = rawItems.map((it) => [...it] as [string, number, number, number]);
    // 마지막 장이 비어도 페이드가 끝나기 전엔 직전 장을 유지
    const items = rawItems.length ? rawItems : this.ashLastItems;
    const z = this.worldCam.zoom;
    const vw = this.scale.width / z;
    const vh = this.scale.height / z;
    const { cx, cy } = this.viewCenter();
    const vx0 = cx - vw / 2 - CELL;
    const vy0 = cy - vh / 2 - CELL;
    const vx1 = cx + vw / 2 + CELL;
    const vy1 = cy + vh / 2 + CELL;
    const P = ASH.phases;
    // 지형 교체가 끝난 뒤에만 걷힘 시작 (교체 대기 중 바다가 비치는 것 방지)
    const clearing = swapped && t >= P.clear;
    const clearU = clearing ? Math.min(1, (t - P.clear) / Math.max(1, P.done - P.clear)) : 0;
    // 초반엔 천천히, 후반에 더 걷히게 (샤라락)
    const clearEase = clearU * clearU * (3 - 2 * clearU);
    // 퍼짐 초반(expand~0)엔 입구에 붙고, covered 이후엔 화면을 가득 채움
    const expand =
      t <= P.cover ? 0 : t >= P.covered ? 1 : (t - P.cover) / Math.max(1, P.covered - P.cover);
    const laid = this.layAshFill(items, o, vx0, vy0, vx1, vy1, expand, clearing);
    const pivot = this.ashEruptPivot();
    let maxD = 1;
    for (const it of laid) {
      const a = anim(it.name);
      const sx = it.x + (a.frameWidth * it.scale) / 2;
      const sy = it.y + (a.frameHeight * it.scale) / 2;
      maxD = Math.max(maxD, Math.hypot(sx - pivot.x, sy - pivot.y));
    }

    while (this.ashPool.length < laid.length) {
      const seed = laid[0]?.name ?? items[0]?.[0];
      if (!seed) break;
      const s = this.add.sprite(0, 0, seed).setOrigin(0).setVisible(false);
      this.ashPool.push(s);
      this.ashLayer.add(s);
    }
    laid.forEach((it, k) => {
      const s = this.ashPool[k];
      if (s.texture.key !== it.name) s.setTexture(it.name);
      const a = anim(it.name);
      const cx = it.x + (a.frameWidth * it.scale) / 2;
      const cy = it.y + (a.frameHeight * it.scale) / 2;
      const dist = Math.hypot(cx - pivot.x, cy - pivot.y);
      // 바깥쪽부터 걷히고, 살짝 바깥으로 밀리며 옅어짐
      const wave = (dist / maxD) * 0.72;
      const local = clearing
        ? Math.min(1, Math.max(0, (clearEase - wave * 0.85) / Math.max(0.12, 1 - wave * 0.85)))
        : 0;
      const alpha = 1 - local;
      const drift = local * (22 + dist * 0.04);
      const ang = Math.atan2(cy - pivot.y, cx - pivot.x);
      const scale = it.scale * (1 - local * 0.4);
      s
        .setFrame(it.f)
        .setPosition(this.snap(it.x + Math.cos(ang) * drift), this.snap(it.y + Math.sin(ang) * drift))
        .setScale(scale)
        .setAlpha(alpha)
        .setVisible(alpha > 0.03);
    });
    for (let k = laid.length; k < this.ashPool.length; k += 1) {
      this.ashPool[k].setVisible(false).setScale(1).setAlpha(1);
    }

    const { mapLocal } = this.ashViewFit(o, vx0, vy0, vx1, vy1, expand);
    const mapX = (localX: number) => mapLocal(localX, 0).x;
    const mapY = (localY: number) => mapLocal(0, localY).y;

    // 가득 찬 뒤~지형 교체 전, 그리고 걷힘 중엔 화면 덮개로 빈틈(바다)을 가린다
    const holdCover = !swapped && t >= P.covered;
    const solidWindow = t >= ASH.solid.from_ms && t < ASH.solid.to_ms;
    const veilAlpha = clearing ? Math.max(0, 1 - clearEase) : holdCover || solidWindow ? 1 : 0;
    const showVeil = veilAlpha > 0.02;
    this.ashSolid.setVisible(showVeil);
    if (showVeil) {
      this.ashSolid.setAlpha(veilAlpha).setPosition(vx0, vy0).setSize(vx1 - vx0, vy1 - vy0);
    } else {
      this.ashSolid.setAlpha(1);
    }
    const edgeAlpha = clearing ? Math.max(0, 1 - clearEase * 1.15) : showVeil ? 0 : 1;
    const g = this.ashEdge.clear().setVisible(!showVeil && edgeAlpha > 0.02);
    this.ashEdge.setAlpha(edgeAlpha);
    if (!showVeil && edgeAlpha > 0.02) {
      const color = hex(ASH.solid.color);
      const runs = ASH_RUNS[Math.min(i, ASH_RUNS.length - 1)];
      const clampX = (v: number) => Math.min(vx1, Math.max(vx0, mapX(v)));
      const clampY = (v: number) => Math.min(vy1, Math.max(vy0, mapY(v)));
      for (const [a, b, d, k] of runs.top) {
        if (b > a) g.fillStyle(color, k).fillRect(clampX(a), vy0, clampX(b) - clampX(a), mapY(d) - vy0);
      }
      for (const [a, b, d, k] of runs.bottom) {
        if (b > a) g.fillStyle(color, k).fillRect(clampX(a), mapY(d), clampX(b) - clampX(a), vy1 - mapY(d));
      }
      for (const [a, b, d, k] of runs.left) {
        if (b > a) g.fillStyle(color, k).fillRect(vx0, clampY(a), mapX(d) - vx0, clampY(b) - clampY(a));
      }
      for (const [a, b, d, k] of runs.right) {
        if (b > a) g.fillStyle(color, k).fillRect(mapX(d), clampY(a), vx1 - mapX(d), clampY(b) - clampY(a));
      }
    }
  }

  private ashLevel(t: number, swapped = true) {
    const P = ASH.phases;
    if (t < P.cover) return 0;
    if (t < P.covered) return (t - P.cover) / (P.covered - P.cover);
    if (!swapped || t < P.clear) return 1;
    const u = Math.min(1, (t - P.clear) / Math.max(1, P.done - P.clear));
    const ease = u * u * (3 - 2 * u);
    return Math.max(0, 1 - ease);
  }

  private ashSentAt = 0;

  /** 화면 몇 곳의 화산재 진하기(0~1). RN 버튼·상단 바가 구름에 덮이는 것처럼 흐려지게 쓴다 */
  private sendAsh(now: number, level: number, force = false) {
    if (!force && now - this.ashSentAt < 50) return;
    this.ashSentAt = now;
    const v = Math.round(level * 20) / 20;
    const block = this.ex ? this.ex.t >= ASH.phases.cover : false;
    send({ type: 'ash', top: v, mid: v, bottom: v, block });
  }

  private startPanic() {
    const engine = this.walk.engine;
    this.panic = null;
    if (!engine || !this.creature.visible) return;
    const stage = engine.stageId as PanicStage;
    this.panic = {
      stage,
      x: engine.x,
      y: engine.y,
      home: { x: engine.x, y: engine.y },
      facing: Math.random() < 0.5 ? -1 : 1,
      wantFacing: 0,
      target: null,
      retarget: 0,
      sweatIn: rand(350, 700),
      bangIn: 130,
      delay: rand(0, 160),
      mode: 'startle',
      src: panicStartle(stage),
      player: new Player(anim(panicStartle(stage)), false),
      fx: [],
    };
  }

  private stopPanic() {
    if (!this.panic) return;
    this.panic = null;
    for (const s of this.panicFx.list) (s as Phaser.GameObjects.Sprite).setVisible(false);
    this.walk.engine = null;
    this.walk.pointsKey = '';
  }

  private panicTarget(p: PanicActor): Point {
    const cells = this.walk.setup?.cells ?? [];
    const near = cells
      .map((c) => ({ x: (c.col + 0.5) * CELL, y: (c.row + 0.5) * CELL }))
      .filter((q) => Math.hypot(q.x - p.home.x, q.y - p.home.y) <= PANIC_RADIUS);
    for (let k = 0; k < 12; k += 1) {
      if (near.length === 0) break;
      const q = near[Math.floor(Math.random() * near.length)];
      const x = q.x + rand(-0.3, 0.3) * CELL;
      const y = q.y + rand(-0.3, 0.3) * CELL;
      if (crossesVolcano(this.stage, p, { x, y })) continue;
      if (Math.hypot(x - p.x, y - p.y) > CELL * 0.6) return { x, y };
    }
    return { ...p.home };
  }

  private stepPanic(dt: number) {
    const p = this.panic;
    if (!p) return;
    for (const f of p.fx) f.pl.step(dt);
    p.fx = p.fx.filter((f) => !f.pl.done);
    if (p.delay > 0) {
      p.delay -= dt;
      return;
    }
    p.bangIn -= dt;
    if (p.bangIn <= 0 && !p.fx.some((f) => f.k === 'fx-panic-bang')) {
      p.fx.push({ k: 'fx-panic-bang', pl: new Player(anim('fx-panic-bang'), false) });
      p.bangIn = rand(1600, 3200);
    }
    if (p.mode === 'startle') {
      p.player.step(dt);
      if (p.player.done) {
        p.mode = 'run';
        p.src = panicRun(p.stage);
        p.player = new Player(anim(p.src));
      }
      return;
    }
    if (!p.target || p.retarget <= 0) {
      p.target = this.panicTarget(p);
      p.retarget = rand(350, 900);
      const nf = p.target.x >= p.x ? 1 : -1;
      if (nf !== p.facing) p.wantFacing = nf;
    }
    p.retarget -= dt;
    const f0 = p.player.f;
    let d = p.player.step(dt);
    if (p.wantFacing && p.player.f !== f0) {
      p.facing = p.wantFacing;
      p.wantFacing = 0;
    }
    if (!(d > 0)) d = (dt / 1000) * 2.4 * CELL;
    const dx = p.target.x - p.x;
    const dy = p.target.y - p.y;
    const L = Math.hypot(dx, dy);
    if (L <= d) {
      p.x = p.target.x;
      p.y = p.target.y;
      p.retarget = 0;
    } else {
      p.x += (dx / L) * d;
      p.y += (dy / L) * d;
    }
    p.sweatIn -= dt;
    if (p.sweatIn <= 0) {
      p.sweatIn = rand(450, 900);
      p.fx.push({ k: 'fx-panic-sweat', pl: new Player(anim('fx-panic-sweat'), false) });
    }
  }

  private drawPanic() {
    const p = this.panic;
    if (!p) return;
    const half = this.walk.shown / 2;
    const flip = p.facing < 0;
    this.setCreatureFrame(p.src, p.player.f, flip);
    const lift = p.player.lift();
    this.creature.setPosition(this.snap(p.x - half) + half, this.snap(p.y - half) + half);
    this.creatureBody.y = this.snap(lift);
    this.creatureShadow.y = 0;
    this.poseWear(flip, p.src, p.player.f);
    const gx = this.snap(p.x - half);
    const gy = this.snap(p.y - half + lift);
    while (this.panicFx.length < p.fx.length) this.panicFx.add(this.add.sprite(0, 0, 'fx-panic-bang').setOrigin(0));
    const sprites = this.panicFx.list as Phaser.GameObjects.Sprite[];
    p.fx.forEach((f, k) => {
      const a = f.pl.a;
      const at = panicAttach(p.stage, f.k);
      const pv = a.pivot ?? [a.frameWidth / 2, a.frameHeight / 2];
      const fxFlip = flip && f.k !== 'fx-panic-bang';
      const ax = flip ? 32 - at[0] : at[0];
      const px = fxFlip ? a.frameWidth - pv[0] : pv[0];
      const s = sprites[k];
      if (s.texture.key !== f.k) s.setTexture(f.k);
      s.setFrame(f.pl.f)
        .setFlipX(fxFlip)
        .setPosition(gx + ax - px, gy + at[1] - pv[1])
        .setVisible(true);
    });
    for (let k = p.fx.length; k < sprites.length; k += 1) sprites[k].setVisible(false);
  }

  // ------------------------------------------------------------------ 장식 (BeachPlay decor + PlacedDecorDrop)
  /** RN useResponsive().scale 과 같다: PixelRatio.roundToNearestPixel(n × factor) */
  private sc(n: number) {
    return Math.round(n * this.state.factor * this.dpr) / this.dpr;
  }

  private wu(n: number) {
    return this.sc(n) / this.baseDp();
  }

  private dotSprite(id: string, size: number) {
    if (this.textures.exists(`shop-${id}`)) {
      const img = this.add.image(0, 0, `shop-${id}`).setOrigin(0).setDisplaySize(size, size);
      return { img, w: size, h: size };
    }
    const rows = PATTERNS[id as keyof typeof PATTERNS];
    if (!rows) return null;
    const cols = rows[0]?.length || 8;
    const cell = Math.max(2, Math.floor(size / Math.max(cols, 1)));
    const img = this.add.image(0, 0, `dot-${id}`).setOrigin(0).setScale(cell);
    return { img, w: cell * cols, h: cell * rows.length };
  }

  /** 떨어지는 연출을 이미 보여 준 장식. 다른 이유로 다시 그릴 때 또 떨어지지 않게 한다 */
  private freshShown: string | null = null;

  private decorTweens: Phaser.Tweens.Tween[] = [];

  private buildDecor() {
    for (const t of this.decorTweens) t.stop();
    this.decorTweens = [];
    this.decor.removeAll(true);
    const s = this.state;
    const blocks: WorldBox[] = [];
    for (const entry of s.placed) {
      if (!cellOnLand(this.stage, entry)) continue;
      const box = cellBox(this.stage, entry);
      blocks.push(box);
      if (s.lastPlaced?.itemId === entry.itemId) {
        this.dropDecor(entry.sprite, box.left, box.top, CELL, this.freshShown !== entry.itemId);
        continue;
      }
      const spr = this.dotSprite(entry.sprite, CELL);
      if (!spr) continue;
      spr.img.setPosition(box.left + (CELL - spr.w) / 2, box.top + (CELL - spr.h) / 2);
      this.decor.add(spr.img);
    }
    setDecorBlocks(blocks);
    this.freshShown = s.lastPlaced?.itemId ?? null;
  }

  /** 막 심은 장식: 위에서 떨어지며 커졌다가 자리 잡고, 네 방향으로 반짝이가 튄다 */
  private dropDecor(sprite: string, left: number, top: number, size: number, animate: boolean) {
    const box = this.add.container(left + size / 2, top + size / 2);
    const spr = this.dotSprite(sprite, size);
    if (!spr) return;
    spr.img.setPosition(-spr.w / 2, -spr.h / 2);
    const body = this.add.container(0, 0, [spr.img]);
    box.add(body);
    this.decor.add(box);
    if (!animate) return;
    const sparks = [0, 1, 2, 3].map((i) => {
      const r = this.add.rectangle(0, 0, 6, 6, hex(i % 2 === 0 ? pixel.tangerine : pixel.sand)).setAlpha(0);
      box.addAt(r, 0);
      return { r, angle: (i / 4) * Math.PI * 2 };
    });
    const drop = { v: 0 };
    const paint = () => {
      body.y = -size * 0.9 * (1 - drop.v);
      body.setScale(drop.v);
      body.setAlpha(drop.v < 0.2 ? drop.v / 0.2 : 1);
    };
    paint();
    const chain = this.tweens.chain({
      targets: drop,
      tweens: [
        { v: 1.15, duration: 380, ease: 'Back.Out', easeParams: [1.6], onUpdate: paint },
        { v: 1, duration: 140, ease: 'Cubic.InOut', onUpdate: paint },
      ],
    });
    this.decorTweens.push(chain as unknown as Phaser.Tweens.Tween);
    const spark = { t: 0 };
    const sparkTween = this.tweens.add({
      targets: spark,
      t: 1,
      duration: 700,
      ease: 'Quad.Out',
      onUpdate: () => {
        const t = spark.t;
        for (const s of sparks) {
          s.r.setPosition(Math.cos(s.angle) * size * 0.7 * t, Math.sin(s.angle) * size * 0.7 * t);
          s.r.setAlpha(t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7);
        }
      },
    });
    this.decorTweens.push(sparkTween);
  }

  // ------------------------------------------------------------------ 귤새 (WanderingCreature + 모션 엔진)
  private updateWalkers() {
    const s = this.state;
    const w = this.walk;
    w.size = CELL;
    w.unit = w.size / MOTION_SEQ['egg-still'].artSize;
    w.shown = CELL;
    this.creatureBody.setDisplaySize(w.shown, w.shown);
    this.creatureShadow.setDisplaySize(w.shown, w.shown);

    const setup = walkSetup(this.stage);
    const points = setup.points;
    w.setup = setup;
    w.plan = setup.plan;

    // 숲 탐험 애니(찾기·떠나기 포함)가 떠 있는 동안엔 섬 귤새를 숨긴다 (같은 고치가 두 번 보이지 않게)
    const visible = !s.placing && !s.petOpen && !s.hideCreature && !this.explore.visible && points.length > 0;
    const wasVisible = this.creature.visible;
    this.creature.setVisible(visible);
    if (!visible) {
      // RN 에서는 이때 귤새가 사라졌다(언마운트). 다시 나오면 새로 시작한다
      if (wasVisible) w.engine = null;
      w.points = points;
      w.pointsKey = JSON.stringify(points);
      return;
    }

    const key = JSON.stringify(points);
    if (w.engine && key === w.pointsKey) {
      keepOnLand(w.engine, setup);
      return;
    }
    w.points = points;
    w.pointsKey = key;
    if (!w.engine) {
      // 숲 탐험 애니가 끝난 자리(숲 출구 → 가까운 걸을 수 있는 칸)에서 이어 걷는다
      const returning = this.feResume !== null;
      const start = this.feResume ?? points[0];
      this.feResume = null;
      w.engine = createEngine(stageIdFor(s.level), start);
      // 숲에서 돌아온 고치는 뚝 나타나지 않게 잠깐 페이드인한다
      if (returning) {
        this.creatureFadeStart = this.time.now;
        this.creature.setAlpha(0);
      }
      return;
    }
    settleOnLand(w.engine, setup);
  }

  private setCreatureFrame(body: string, frame: number, flip: boolean, shadow: string | undefined = `${body}-shadow`) {
    const size = this.walk.shown;
    if (this.creatureBody.texture.key !== body) this.creatureBody.setTexture(body);
    this.creatureBody.setFrame(frame).setDisplaySize(size, size).setFlipX(flip);
    if (shadow && this.textures.exists(shadow)) {
      if (this.creatureShadow.texture.key !== shadow) this.creatureShadow.setTexture(shadow);
      this.creatureShadow.setFrame(frame).setDisplaySize(size, size).setFlipX(flip).setVisible(true);
    } else {
      this.creatureShadow.setVisible(false);
    }
  }

  private drawCreature(delta: number) {
    const w = this.walk;
    const engine = w.engine;
    if (!engine || !this.creature.visible) {
      this.notice.setVisible(false);
      for (const s of this.panicFx.list) (s as Phaser.GameObjects.Sprite).setVisible(false);
      return;
    }
    const stageId = stageIdFor(this.state.level);
    if (engine.stageId !== stageId) {
      engine.stageId = stageId;
      startRest(engine, MOTION_RULES.firstRestMs);
    }
    if (this.panic) {
      this.drawPanic();
      this.drawNotice(this.time.now);
      return;
    }
    advance(engine, Math.min(MAX_TICK_MS, Math.max(0, delta)), w.unit, w.points, false, w.plan);
    if (w.setup) keepOnLand(engine, w.setup);
    const sheet = MOTION_SEQ[engine.seqId].sheet;
    this.setCreatureFrame(sheet.body as unknown as string, engine.frame, engine.facing === -1, sheet.shadow as unknown as string | undefined);
    // 몸만 위로 뜨고(lift) 그림자는 땅에 그대로
    const half = w.shown / 2;
    this.creature.setPosition(this.snap(engine.x - half) + half, this.snap(engine.y - half) + half);
    if (this.creatureFadeStart !== null) {
      const a = Math.min(1, (this.time.now - this.creatureFadeStart) / CREATURE_FADE_MS);
      this.creature.setAlpha(a);
      if (a >= 1) this.creatureFadeStart = null;
    }
    this.creatureBody.y = this.snap(currentLift(engine, w.unit));
    this.creatureShadow.y = 0;
    this.poseWear(engine.facing === -1, sheet.body as unknown as string, engine.frame);
    this.drawNotice(this.time.now);
  }

  /**
   * 알이 처음 왔을 때 머리 위 말풍선 '!' 텍스처를 한 번만 만든다.
   * 앱 UI 말풍선(WireBubble)과 같은 회갈색 얇은 테두리 · 크림 속. 단위는 알 그림 1px (together prototype/egg-notice 3번안).
   */
  private buildNoticeMarks() {
    if (!this.textures.exists('egg-notice-bubble')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0x8e7958, 1); // 테두리
      g.fillRect(1, 0, 9, 12);
      g.fillRect(0, 1, 11, 10);
      g.fillStyle(0xf4ead2, 1); // 속
      g.fillRect(1, 1, 9, 10);
      g.fillStyle(0xfbf5e6, 1); // 위 밝은 줄
      g.fillRect(1, 1, 9, 1);
      g.fillStyle(0xdccaa4, 1); // 아래 그늘 줄
      g.fillRect(1, 10, 9, 1);
      // 꼬리
      g.fillStyle(0x8e7958, 1);
      g.fillRect(3, 12, 4, 1);
      g.fillRect(4, 13, 2, 1);
      g.fillStyle(0xdccaa4, 1);
      g.fillRect(4, 12, 2, 1);
      g.generateTexture('egg-notice-bubble', 11, 14);
      g.destroy();
    }
    if (!this.textures.exists('egg-notice-bang')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xe8742a, 1);
      g.fillRect(0, 0, 2, 5);
      g.fillRect(0, 6, 2, 2);
      g.generateTexture('egg-notice-bang', 2, 8);
      g.destroy();
    }
    // 반짝 십자 (작은 것 3×3, 큰 것 5×5) — prototype/egg-notice 4번안
    for (const r of [1, 2]) {
      const key = `egg-notice-spark-${r}`;
      if (this.textures.exists(key)) continue;
      const n = r * 2 + 1;
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xfff6c8, 1);
      g.fillRect(r, 0, 1, n);
      g.fillRect(0, r, n, 1);
      g.fillStyle(0xffffff, 1);
      g.fillRect(r, r, 1, 1);
      g.generateTexture(key, n, n);
      g.destroy();
    }
    this.noticeSparks = NOTICE_SPARKS.map(() => this.add.image(0, 0, 'egg-notice-spark-1').setOrigin(0, 0));
    this.noticeBubble = this.add.image(0, 0, 'egg-notice-bubble').setOrigin(0, 0);
    this.noticeBang = this.add.image(0, 0, 'egg-notice-bang').setOrigin(0, 0);
    this.notice = this.add.container(0, 0, [...this.noticeSparks, this.noticeBubble, this.noticeBang]).setVisible(false);
  }

  /** 알 머리 위 말풍선이 위아래로 살짝 통통, '!' 는 가끔 한 칸 톡 */
  private drawNotice(now: number) {
    const show = Boolean(this.state.noticeEgg) && this.creature.visible;
    this.notice.setVisible(show);
    if (!show) {
      return;
    }
    const size = this.walk.shown;
    const k = size / 32; // 알 그림 1px
    const bob = Math.round(Math.sin(now / 300) * 1.2);
    const pop = now % 1800 < 120 ? 1 : 0;
    // 알 그림(32칸) 기준: 말풍선 왼쪽 = 가운데 - 5, 위 = 알 칸 위 - 12 (꼬리 끝이 알 머리 바로 위)
    const left = this.snap(this.creature.x - 5 * k);
    const top = this.snap(this.creature.y - size / 2 + (-12 + bob) * k);
    this.notice.setPosition(0, 0);
    this.noticeBubble.setPosition(left, top).setScale(k);
    this.noticeBang.setPosition(left + 4 * k, this.snap(top + (2 - pop) * k)).setScale(k);

    // 반짝 십자: 알 주변 네 곳에서 번갈아 켜졌다 꺼짐 (돌지 않음). 켜지면 작게 → 크게 → 작게
    const eggLeft = this.creature.x - size / 2;
    const eggTop = this.creature.y - size / 2;
    this.noticeSparks.forEach((spark, index) => {
      const spot = NOTICE_SPARKS[index]!;
      const t = ((now + index * 360) % 1800) / 1800;
      if (t > 0.45) {
        spark.setVisible(false);
        return;
      }
      const r = t < 0.15 || t >= 0.3 ? 1 : 2;
      spark.setTexture(`egg-notice-spark-${r}`).setVisible(true).setScale(k);
      spark.setPosition(this.snap(eggLeft + (spot.x - r) * k), this.snap(eggTop + (spot.y - r) * k));
    });
  }

  // ------------------------------------------------------------------ 숲 탐험 (gachi-island forest-explore)
  private fe: ForestExplore | null = null;
  private feChar: string | null = null;
  private feLoading = false;
  private feWantStop = false;
  /** 떠나기 장면이 끝난 자리. 섬 걷기는 여기서 이어진다 */
  private feResume: { x: number; y: number } | null = null;
  /** 숲에서 돌아온 고치 페이드인 시작 시각 (null 이면 끝) */
  private creatureFadeStart: number | null = null;
  private readonly feTexKey = 'forest-explore-view';

  /** 한 점에 가장 가까운 걸을 수 있는 자리 (칸 중심) */
  private nearestWalkableSpot(p: { x: number; y: number }) {
    const setup = walkSetup(this.stage);
    const cells = setup.cells.map((cell) => ({
      x: (cell.col + 0.5) * CELL,
      y: (cell.row + 0.5) * CELL,
    }));
    return nearestWalkPoint(cells, p) ?? nearestWalkPoint(setup.points, p) ?? null;
  }

  /** 풀숲 애니의 마지막 자리를 가까운 걸을 수 있는 칸으로 옮긴다 */
  private rememberForestExit() {
    if (!this.fe) return;
    const { rec, track } = this.fe.current();
    const exit = track.exit;
    // exit.F 는 발 밑(땅) y. 섬 고치의 위치는 몸 가운데라 한 칸(32)의 절반만큼 위로 올린다
    const raw = exit
      ? { x: FOREST_FRAME.x + exit.x, y: FOREST_FRAME.y + exit.F - CELL / 2 }
      : { x: FOREST_FRAME.x + rec.hx, y: FOREST_FRAME.y + rec.hy };
    // 걸을 수 있는 자리면 애니가 끝난 그 점 그대로, 아니면 가장 가까운 칸
    const setup = walkSetup(this.stage);
    this.feResume = onAllowed(setup, raw) ? raw : this.nearestWalkableSpot(raw);
  }

  private stopForestExplore() {
    this.fe = null;
    this.feChar = null;
    this.feWantStop = false;
    this.explore.removeAll(true);
    this.explore.setVisible(false);
    // 마지막 장의 고치가 텍스처에 남지 않게 지운다
    if (this.textures.exists(this.feTexKey)) {
      const tex = this.textures.get(this.feTexKey) as Phaser.Textures.CanvasTexture;
      const ctx = tex.getContext();
      if (ctx) {
        ctx.clearRect(0, 0, FOREST_EXPLORE_CANVAS.w, FOREST_EXPLORE_CANVAS.h);
        tex.refresh();
      }
    }
    if (this.stage === 3) this.forest.setVisible(true);
    // 떠나기까지 끝나면 섬 귤새를 다시 보인다
    this.updateWalkers();
  }

  private ensureFeTexture() {
    if (this.textures.exists(this.feTexKey)) return;
    const { w, h } = FOREST_EXPLORE_CANVAS;
    const tex = this.textures.createCanvas(this.feTexKey, w, h);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  private layoutForestExploreView() {
    this.ensureFeTexture();
    const origin = forestExploreOrigin();
    this.explore.removeAll(true);
    this.explore.add(this.add.image(0, 0, this.feTexKey).setOrigin(0));
    this.explore.setPosition(origin.x, origin.y).setScale(1).setVisible(true);
    // 애니 판이 숲까지 그리므로 이때 정적 숲을 숨긴다
    this.forest.setVisible(false);
    this.updateWalkers();
  }

  private updateExplore() {
    const s = this.state;
    const blocked = s.placing || s.petOpen || this.stage !== 3;
    if (!s.explore || blocked) {
      // 보상 창을 닫았다(탐험 끝): 찾기 장면 중이면 떠나기 장면을 한 번 보여 준 뒤 정적 숲으로 ('done' 에서 정리)
      if (!s.explore && !blocked && this.fe && (this.fe.phase === 'find' || this.fe.phase === 'leave')) {
        this.fe.leave();
        return;
      }
      if (this.fe || this.explore.visible) this.stopForestExplore();
      // 애니를 불러오는 중에 탐험이 끝나도 숲이 사라진 채 남지 않게 한다
      else if (this.stage === 3) this.forest.setVisible(true);
      return;
    }
    this.feWantStop = false;
    const found = Boolean(s.explore.found);
    const level = s.explore.level ?? 2;
    const char = s.explore.character ?? forestExploreCharacter(level);
    if (this.fe && (this.feChar === char || found)) {
      // 탐험 시간이 끝남 → 다음 넘겨주기(잠겨 안 보이는 순간)에서 찾기 장면으로 (물건 발견 · 폭죽 · 이고 기다리기)
      if (found && (this.fe.phase === 'intro' || this.fe.phase === 'loop')) this.fe.finish();
      if (!this.explore.visible) this.layoutForestExploreView();
      return;
    }
    if (this.feLoading) return;
    // 캐릭터가 바뀌면 이전 애니는 버리고 선택한 고치로 다시 시작
    if (this.fe) this.stopForestExplore();
    this.feLoading = true;
    void createForestExplore(char)
      .then((fx) => {
        if (!this.state.explore) {
          // 로딩 중 탐험이 끝나면 고치를 올리지 않는다
          return;
        }
        const want = this.state.explore.character ?? forestExploreCharacter(this.state.explore.level ?? 2);
        if (want !== char && !this.state.explore.found) return;
        this.fe = fx;
        this.feChar = char;
        // 숲에 들어가는 intro가 끝나면 RN 타이머를 연다
        this.fe.onPhase = (phase) => {
          if (phase === 'loop') send({ type: 'explore-entered' });
        };
        // 이미 찾은 뒤에 화면이 다시 열렸으면(새로고침 등) 시작 장면 없이 '물건을 이고 기다리는' 자세부터
        if (this.state.explore.found) fx.holdFound();
        this.layoutForestExploreView();
      })
      .finally(() => {
        this.feLoading = false;
      });
  }

  /** 시간 바를 숲 한가운데에 만든다. 위치는 여기서만 정하고 카메라마다 다시 계산하지 않는다 */
  private buildExploreTimer() {
    const y = -14;
    const bg = this.add.graphics();
    bg.fillStyle(hex(pixel.ink), 1);
    bg.fillRect(-EXPLORE_BAR_W / 2, y, EXPLORE_BAR_W, EXPLORE_BAR_H);
    bg.fillStyle(hex(pixel.white), 0.55);
    bg.fillRect(
      -EXPLORE_BAR_W / 2 + EXPLORE_BAR_BORDER,
      y + EXPLORE_BAR_BORDER,
      EXPLORE_BAR_W - EXPLORE_BAR_BORDER * 2,
      EXPLORE_BAR_H - EXPLORE_BAR_BORDER * 2,
    );
    this.exploreTimerFill = this.add.graphics();
    this.exploreTimerLabel = this.add
      .text(0, y + EXPLORE_BAR_H + 4, '', {
        fontFamily: 'sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: pixel.ink,
        align: 'center',
        resolution: Math.max(1, this.dpr),
      })
      .setOrigin(0.5, 0);
    this.exploreTimer = this.add.container(
      FOREST_FRAME.x + FOREST_FRAME.w / 2,
      FOREST_FRAME.y + FOREST_FRAME.h / 2,
      [bg, this.exploreTimerFill, this.exploreTimerLabel],
    );
    this.exploreTimer.setVisible(false);
    this.world.add(this.exploreTimer);
  }

  /** 남은 시간만 갱신한다. 좌표를 매 프레임 고치면 숲과 어긋나 흔들린다 */
  private syncExploreTimer() {
    const ex = this.state.explore;
    const started = ex?.startedAt ?? 0;
    const ends = ex?.endsAt ?? 0;
    const show = this.stage === 3 && Boolean(ex && !ex.found && started > 0 && ends > started);
    this.exploreTimer.setVisible(show);
    if (!show) return;
    const now = Date.now();
    const ratio = Math.min(1, Math.max(0, 1 - (now - started) / (ends - started)));
    const label = formatExploreRemain(ends - now);
    if (this.exploreTimerLabel.text !== label) this.exploreTimerLabel.setText(label);
    const key = ratio.toFixed(3);
    if (key === this.exploreTimerKey) return;
    this.exploreTimerKey = key;
    const innerW = EXPLORE_BAR_W - EXPLORE_BAR_BORDER * 2;
    const innerH = EXPLORE_BAR_H - EXPLORE_BAR_BORDER * 2;
    const y = -14 + EXPLORE_BAR_BORDER;
    this.exploreTimerFill.clear();
    this.exploreTimerFill.fillStyle(hex(pixel.leaf), 1);
    this.exploreTimerFill.fillRect(-EXPLORE_BAR_W / 2 + EXPLORE_BAR_BORDER, y, Math.max(0, innerW * ratio), innerH);
  }

  private drawExplore(_now: number, delta: number) {
    if (!this.fe || !this.explore.visible) return;
    this.fe.update(delta);
    const tex = this.textures.get(this.feTexKey) as Phaser.Textures.CanvasTexture;
    const ctx = tex.getContext();
    if (!ctx) return;
    ctx.clearRect(0, 0, FOREST_EXPLORE_CANVAS.w, FOREST_EXPLORE_CANVAS.h);
    this.fe.draw(ctx);
    tex.refresh();
    if (this.fe.phase === 'done') {
      this.rememberForestExit();
      this.stopForestExplore();
    }
  }

  // ------------------------------------------------------------------ 프레임
  update(now: number, delta: number) {
    const dt = Math.min(MAX_TICK_MS, Math.max(0, delta));
    this.stepVolcano(dt);
    this.stepExpand(dt);
    this.stepPanic(dt);
    // 숲 탐험이 끝나 고치가 돌아오는 프레임에 바로 그 자리로 그리도록, 탐험을 귤새보다 먼저 갱신한다
    this.drawExplore(now, delta);
    this.drawCreature(delta);
    if (this.seaClock.tick(delta)) {
      this.stepWater();
    }
    this.syncExploreTimer();
    this.flushCamera();

    const fps = this.fps;
    fps.frames += 1;
    fps.dur += delta;
    fps.maxGap = Math.max(fps.maxGap, delta);
    if (delta > 33) fps.long += 1;
    if (fps.dur >= 500) {
      send({ type: 'fps', frames: fps.frames, dur: fps.dur, maxGap: Math.round(fps.maxGap), long: fps.long });
      this.fps = { frames: 0, dur: 0, maxGap: 0, long: 0 };
    }
  }
}

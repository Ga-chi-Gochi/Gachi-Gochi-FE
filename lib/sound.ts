// 효과음·배경음 (임시 테스트용).
// 소리 파일은 음악 툴(together/prototype/music-studio)에서 만든 것: BGM = 12차 G2-2 64마디판(1~32마디는 8차 G2 와 같고 33~64마디 추가,
// 104BPM · 147.7초, 끝→처음 그대로 반복), 효과음 = 각 순간의 1번 후보.
// 한곳에서만 재생해서 크기·쿨다운·켜고 끄기를 맞춘다. 화면 코드에서는 playSound('ui-tap') 처럼만 부른다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { AppState, Platform } from 'react-native';

const SOURCES = {
  'ui-tap': require('@/assets/sounds/ui-tap.m4a'),
  'ui-back': require('@/assets/sounds/ui-back.m4a'),
  'ui-open': require('@/assets/sounds/ui-open.m4a'),
  'ui-error': require('@/assets/sounds/ui-error.m4a'),
  'ui-confirm': require('@/assets/sounds/ui-confirm.m4a'),
  'reward-coin': require('@/assets/sounds/reward-coin.m4a'),
  'reward-cert': require('@/assets/sounds/reward-cert.m4a'),
  'reward-levelup': require('@/assets/sounds/reward-levelup.m4a'),
  'shop-buy': require('@/assets/sounds/shop-buy.m4a'),
  'shop-short': require('@/assets/sounds/shop-short.m4a'),
  'egg-reward': require('@/assets/sounds/egg-reward.m4a'),
  'bird-chirp': require('@/assets/sounds/bird-chirp.m4a'),
  'bird-grow': require('@/assets/sounds/bird-grow.m4a'),
  'place-drop': require('@/assets/sounds/place-drop.m4a'),
  'place-invalid': require('@/assets/sounds/place-invalid.m4a'),
  'volcano-boom': require('@/assets/sounds/volcano-boom.m4a'),
  'volcano-ash': require('@/assets/sounds/volcano-ash.m4a'),
  'volcano-newland': require('@/assets/sounds/volcano-newland.m4a'),
  // 따로 고를 수 있게 나눈 자리 (처음엔 지금 소리와 같은 파일)
  // 메뉴·나침반 닫기: 여는 소리(ui-open)와 짝. 뒤로·창 닫기(ui-back)와 따로
  'ui-close': require('@/assets/sounds/ui-close.m4a'),
  'bong-limit': require('@/assets/sounds/bong-limit.m4a'),
  // 아직 앱에 그 동작이 없는 자리 (소리만 골라 둠): 장식 들기 · 숫자 올라가는 틱
  'place-pick': require('@/assets/sounds/place-pick.m4a'),
  'reward-count': require('@/assets/sounds/reward-count.m4a'),
} as const;

export type SoundId = keyof typeof SOURCES;

// ---------------------------------------------------------------- 개발 중 코드 바꿔 끼우기(빠른 새로고침) 대비
// 이 파일이 다시 실행되면 예전 실행의 배경음·파도가 붙잡을 곳 없이 계속 울렸다(설정에서 꺼도 안 꺼짐).
// 그래서 실행마다 번호를 올리고, 예전 실행이 만든 소리는 모두 멈춘다. 예전 실행의 함수는 번호가 달라 소리를 내지 않는다.
type SoundGlobal = { __gachiSoundGen?: number; __gachiSoundPlayers?: Set<AudioPlayer> };
const soundGlobal = globalThis as unknown as SoundGlobal;
const GEN = (soundGlobal.__gachiSoundGen ?? 0) + 1;
soundGlobal.__gachiSoundGen = GEN;
soundGlobal.__gachiSoundPlayers?.forEach((old) => {
  try {
    old.pause();
    old.remove();
  } catch {
    // 이미 정리됨
  }
});
const livePlayers = new Set<AudioPlayer>();
soundGlobal.__gachiSoundPlayers = livePlayers;
const stale = () => soundGlobal.__gachiSoundGen !== GEN;
/** 만든 소리를 기록해 두고(다음 실행 때 정리) 돌려준다 */
function track(player: AudioPlayer) {
  livePlayers.add(player);
  return player;
}

/** 같은 자리인데 낼 때마다 조금씩 다르게 (음높이 -2·-1·0·+1·+2 반음). 귤새 만지기 */
const VARIANTS: Partial<Record<SoundId, number[]>> = {
  'bird-chirp': [
    require('@/assets/sounds/bird-chirp-m2.m4a'),
    require('@/assets/sounds/bird-chirp-m1.m4a'),
    require('@/assets/sounds/bird-chirp.m4a'),
    require('@/assets/sounds/bird-chirp-p1.m4a'),
    require('@/assets/sounds/bird-chirp-p2.m4a'),
  ],
};

/**
 * 효과음 크기 (0~1). 소리 파일은 소리 고르기 패널(together/prototype/button-sounds)에서 종류별로 크기를 맞춘 것이라
 * 패널에서 들은 그대로(1) 낸다. (2026-12-01 사용자가 고른 소리로 교체)
 */
const VOLUME: Partial<Record<SoundId, number>> = {};
/** 같은 소리를 너무 자주 겹쳐 내지 않게 (ms) */
const COOLDOWN_MS = 80;

const BGM_SOURCE = require('@/assets/sounds/bgm-island.m4a');
const AMBIENT_SOURCE = require('@/assets/sounds/amb-waves.m4a');
/** BGM 은 효과음보다 작게(음악 툴 분석: BGM 이 효과음보다 6~10dB 아래여야 함) */
const BGM_VOLUME = 0.35;
/** 파도는 늘 바탕에 아주 작게 */
const AMBIENT_VOLUME = 0.12;

/**
 * 짧은 곡(징글)은 배경음과 겹치면 두 곡이 같이 들려 어지럽다 → 징글 길이만큼 배경음을 0 으로 내렸다가 천천히 되돌린다.
 * 값은 징글 길이(ms, 음악 툴 catalog 기준) + 여유.
 */
const JINGLE_MS: Partial<Record<SoundId, number>> = {
  'bird-grow': 2400, // 반짝 차임 2.1초
  'volcano-newland': 4500,
  'reward-levelup': 2500,
  'reward-cert': 2300,
};
const DUCK_FADE_MS = 900;
let duck = 1;
let duckTimer: ReturnType<typeof setTimeout> | null = null;
let fadeTimer: ReturnType<typeof setInterval> | null = null;

function applyBgmVolume() {
  if (bgm) bgm.volume = BGM_VOLUME * bgmLevel * duck;
}

/** 배경음을 ms 동안 끄고 그 뒤 DUCK_FADE_MS 에 걸쳐 원래 크기로 */
function duckMusicFor(ms: number) {
  if (duckTimer) clearTimeout(duckTimer);
  if (fadeTimer) clearInterval(fadeTimer);
  duck = 0;
  applyBgmVolume();
  duckTimer = setTimeout(() => {
    duckTimer = null;
    const startedAt = Date.now();
    fadeTimer = setInterval(() => {
      duck = Math.min(1, (Date.now() - startedAt) / DUCK_FADE_MS);
      applyBgmVolume();
      if (duck >= 1 && fadeTimer) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }, 50);
  }, ms);
}

// ---------------------------------------------------------------- 소리 고르기(시험용): 자리마다 다른 파일로 바꿔 끼우기
/** 바꿔 낄 소리: 파일 주소(+길이) 또는 'none'(소리 없음). 없으면 원래 파일 */
export type SoundOverride = { uri: string; sec: number } | 'none';
const overrides = new Map<SoundId, SoundOverride>();
const uriPlayers = new Map<string, AudioPlayer>();
const listeners = new Set<(id: SoundId) => void>();

export function setSoundOverride(id: SoundId, override?: SoundOverride) {
  if (override) overrides.set(id, override);
  else overrides.delete(id);
}

/** 어떤 자리의 소리가 났는지 알림 (소리 고르기 막대가 '방금 난 소리' 를 보여 줄 때) */
export function onSoundPlayed(listener: (id: SoundId) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 주소로 바로 한 번 (미리 듣기용, 알림 없음) */
export function playUri(uri: string, volume = 1) {
  try {
    let player = uriPlayers.get(uri);
    if (!player) {
      player = track(createAudioPlayer({ uri }));
      uriPlayers.set(uri, player);
    }
    player.volume = volume;
    void player.seekTo(0).catch(() => undefined);
    player.play();
  } catch {
    // 무시
  }
}

/** 원래 파일로 한 번 (미리 듣기용, 바꿔 낀 것·알림 무시) */
export function playOriginal(id: SoundId) {
  try {
    let player = players.get(id);
    if (!player) {
      player = track(createAudioPlayer(SOURCES[id]));
      players.set(id, player);
    }
    player.volume = VOLUME[id] ?? 1;
    void player.seekTo(0).catch(() => undefined);
    player.play();
  } catch {
    // 무시
  }
}

/**
 * 버튼 소리는 스타듀밸리처럼 세 갈래로만: 클릭(ui-tap) · 메뉴 열고 닫기(ui-open / ui-close 짝) · 뒤로·닫기(ui-back).
 * 버튼 글자로만 정한다(색 X): 뒤로·닫기·나중·이따가·취소 → ui-back, 나머지(탭·확인·이름 고르기 포함) → ui-tap.
 * 메뉴·나침반은 화면 쪽에서 ui-open / ui-close.
 */
/** 누르면 곧바로 결과 소리(짤랑 · 귤 받기 · 알 받기)가 나는 버튼: 클릭 소리를 빼서 두 번 겹치지 않게 (스타듀 구매처럼) */
const RESULT_LABELS = new Set(['사게', '보상 받게', '받아 봅서']);
/** 누르는 순간 그 행동 소리가 나는 버튼: 클릭 대신 그 소리 하나만 ('옮기게' = 놓인 장식을 집어 듦) */
const ACTION_SOUNDS: Record<string, SoundId> = { 옮기게: 'place-pick' };

export function buttonSoundId(label: string, back = false): SoundId | null {
  if (RESULT_LABELS.has(label)) return null;
  if (ACTION_SOUNDS[label]) return ACTION_SOUNDS[label];
  if (back || /뒤로|닫|이따가|취소|나중|벗게/.test(label)) return 'ui-back';
  return 'ui-tap';
}

/** 버튼 글자로 클릭 소리 (결과 소리가 따로 나는 버튼은 조용히) */
export function playButtonSound(label: string) {
  const id = buttonSoundId(label);
  if (id) playSound(id);
}

// 소리 고르기 페이지(public/sound-lab/index.html)가 같은 주소의 iframe 으로 앱을 띄우고 여기를 부른다 (웹만)
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  (window as unknown as { __gachiSound?: unknown }).__gachiSound = {
    setSoundOverride: (id: SoundId, override?: SoundOverride) => setSoundOverride(id, override),
    onSoundPlayed: (listener: (id: SoundId) => void) => onSoundPlayed(listener),
    playOriginal: (id: SoundId) => playOriginal(id),
    // 화산처럼 직접 내기 어려운 장면을 앱 그대로(배경음 줄이기 포함) 들어 보기용
    playSound: (id: SoundId) => playSound(id),
    setMusicLevel: (level: number) => setMusicLevel(level),
    startMusic: () => startMusic(),
  };
}

const players = new Map<string, AudioPlayer>();
const lastPlayed = new Map<SoundId, number>();
let bgm: AudioPlayer | null = null;
let ambient: AudioPlayer | null = null;
let enabled = true;
let started = false;
let bgmLevel = 1;

/** 효과음 한 번 */
export function playSound(id: SoundId) {
  if (stale() || !enabled || !sfxOn) return;
  const now = Date.now();
  if (now - (lastPlayed.get(id) ?? 0) < COOLDOWN_MS) return;
  lastPlayed.set(id, now);
  listeners.forEach((listener) => listener(id));
  const override = overrides.get(id);
  if (override === 'none') return;
  if (override) {
    playUri(override.uri);
    if (JINGLE_MS[id]) duckMusicFor(override.sec * 1000 + 300);
    return;
  }
  try {
    const variants = VARIANTS[id];
    const pick = variants ? Math.floor(Math.random() * variants.length) : -1;
    const key = pick >= 0 ? `${id}#${pick}` : id;
    let player = players.get(key);
    if (!player) {
      player = track(createAudioPlayer(pick >= 0 ? variants![pick] : SOURCES[id]));
      players.set(key, player);
    }
    player.volume = VOLUME[id] ?? 1;
    void player.seekTo(0).catch(() => undefined);
    player.play();
    const jingle = JINGLE_MS[id];
    if (jingle) duckMusicFor(jingle);
  } catch {
    // 소리는 없어도 앱은 돌아가야 한다
  }
}

/** 배경음·파도 시작 (여러 번 불러도 한 번만) */
export function startMusic() {
  if (stale() || !enabled || !musicOn) return;
  try {
    if (!bgm) {
      bgm = track(createAudioPlayer(BGM_SOURCE));
      bgm.loop = true;
    }
    if (!ambient) {
      ambient = track(createAudioPlayer(AMBIENT_SOURCE));
      ambient.loop = true;
    }
    applyBgmVolume();
    ambient.volume = AMBIENT_VOLUME;
    if (!bgm.playing) bgm.play();
    if (!ambient.playing) ambient.play();
    started = true;
  } catch {
    // 무시
  }
}

function pauseMusic() {
  bgm?.pause();
  ambient?.pause();
}

/** 화산 같은 큰 사건 때 BGM 을 줄였다(0~1) 되돌린다 */
export function setMusicLevel(level: number) {
  bgmLevel = Math.max(0, Math.min(1, level));
  applyBgmVolume();
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on) startMusic();
  else pauseMusic();
}

export function isSoundEnabled() {
  return enabled;
}

// ---------------------------------------------------------------- 설정: 배경음 · 효과음 켜고 끄기 (기기에 저장, 로컬 데이터 초기화와 무관)
const SETTINGS_KEY = 'settings/sound';
let musicOn = true;
let sfxOn = true;
const settingListeners = new Set<() => void>();

export type SoundSettings = { music: boolean; sfx: boolean };

export function getSoundSettings(): SoundSettings {
  return { music: musicOn, sfx: sfxOn };
}

export function onSoundSettings(listener: () => void) {
  settingListeners.add(listener);
  return () => {
    settingListeners.delete(listener);
  };
}

export function setSoundSetting(kind: keyof SoundSettings, on: boolean) {
  if (kind === 'music') {
    musicOn = on;
    if (on) startMusic();
    else pauseMusic();
  } else {
    sfxOn = on;
  }
  settingListeners.forEach((listener) => listener());
  void AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ music: musicOn, sfx: sfxOn })).catch(() => undefined);
}

async function loadSoundSettings() {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<SoundSettings>;
    musicOn = saved.music !== false;
    sfxOn = saved.sfx !== false;
    if (!musicOn) pauseMusic();
    settingListeners.forEach((listener) => listener());
  } catch {
    // 기본값(켜짐)
  }
}

let initialized = false;

/** 앱 시작 때 한 번 (루트 레이아웃) */
export function initSound() {
  if (initialized) return;
  initialized = true;
  void loadSoundSettings();
  // 임시 테스트: 아이폰 무음 스위치가 켜져 있어도 들리게, 다른 앱 소리와 섞이게
  void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    // 브라우저는 사용자가 한 번 누르기 전엔 소리를 막는다 → 첫 터치에 배경음 시작.
    // 폰 브라우저는 손가락 pointerdown 을 '사용자가 누름'으로 안 쳐서(손을 뗄 때부터 인정) 여러 이벤트를 같이 듣고,
    // 실제로 재생이 시작된 걸 확인한 뒤에만 리스너를 지운다. (거부되면 다음 터치에 다시 시도)
    const events = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
    const unlock = () => {
      startMusic();
      setTimeout(() => {
        if (bgm?.playing || !enabled) events.forEach((name) => document.removeEventListener(name, unlock, true));
      }, 300);
    };
    events.forEach((name) => document.addEventListener(name, unlock, true));
  } else {
    startMusic();
  }
  // 앱이 뒤로 가면 배경음을 멈추고, 돌아오면 다시
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      if (started && enabled && musicOn) startMusic();
    } else {
      pauseMusic();
    }
  });
}

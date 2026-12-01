'use no memo';
/**
 * 소리 고르기 (시험용, 웹만): 앱을 쓰면서 버튼을 누르면 '방금 난 소리' 가 뜨고, ◀ ▶ 로 후보를 바꿔 끼운다.
 * 후보 파일은 public/sound-lab (together/prototype/button-sounds 에서 만든 것, 커밋 안 함).
 * 켜기: 주소 뒤에 ?lab=1 (끄기 ?lab=0). PC 에선 /sound-lab/index.html (왼쪽 앱 + 오른쪽 고르기 판) 을 쓴다. 고른 건 localStorage 에 저장.
 */
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { onSoundPlayed, playOriginal, playUri, setSoundOverride, type SoundId } from '@/lib/sound';

type Cand = { id: string; label: string; file: string; sec: number; file2?: string; sec2?: number; now?: boolean };
type Act = { id: string; group: string; name: string; where: string; cands: Cand[] };
type Option = { id: string; label: string; file?: string; sec?: number; file2?: string; sec2?: number };

const BASE = '/sound-lab/';
const PICKS_KEY = 'sound-lab-picks';
const POS_KEY = 'sound-lab-pos';

/** 후보 페이지 항목 → 앱 소리 자리 (null = 앱에 아직 그 소리 자리가 없음) */
const SLOT: Record<string, SoundId | null> = {
  tap: 'ui-tap',
  'menu-open': 'ui-open',
  back: 'ui-back',
  toggle: null,
  buy: 'shop-buy',
  short: 'shop-short',
  place: 'place-drop',
  pick: 'place-pick',
  invalid: 'place-invalid',
  coin: 'reward-coin',
  count: null,
  limit: 'bong-limit',
  cert: 'reward-cert',
  egg: 'egg-reward',
  collect: null,
  chirp: 'bird-chirp',
  grow: 'bird-grow',
  blip: null,
  notify: null,
  'v-boom': 'volcano-boom',
  'v-ash': 'volcano-ash',
  'v-newland': 'volcano-newland',
};

/** 짝 자리: 메뉴·나침반 여는 소리를 고르면 닫는 소리(file2)도 같이 */
const SLOT2: Record<string, SoundId> = { 'menu-open': 'ui-close' };

const INK = '#3A2A1E';
const SUB = '#786048';

function enabledNow() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const q = new URLSearchParams(window.location.search).get('lab');
  if (q === '1') window.localStorage.setItem('sound-lab', '1');
  if (q === '0') window.localStorage.removeItem('sound-lab');
  // 소리 고르기 페이지 안(iframe)에서는 그 페이지가 오른쪽에 크게 보여 주므로 앱 위 막대는 안 띄운다.
  // 앱 위 막대는 폰에서 따로 볼 때만: 주소 뒤에 ?lab=1
  if (window.self !== window.top) return false;
  return window.localStorage.getItem('sound-lab') === '1';
}

function optionsOf(act: Act): Option[] {
  const slot = SLOT[act.id];
  return [
    { id: 'default', label: slot ? '지금 앱 소리' : '(앱에 아직 이 소리 자리가 없어요)' },
    ...act.cands
      .filter((c) => !c.now)
      .map((c) => ({
        id: c.id,
        label: c.label,
        file: BASE + c.file,
        sec: c.sec,
        file2: c.file2 ? BASE + c.file2 : undefined,
        sec2: c.sec2,
      })),
    { id: 'none', label: '소리 없음' },
  ];
}

function apply(act: Act, pick: string | undefined) {
  const slot = SLOT[act.id];
  const slot2 = SLOT2[act.id];
  if (!slot) return;
  if (!pick || pick === 'default') {
    setSoundOverride(slot, undefined);
    if (slot2) setSoundOverride(slot2, undefined);
    return;
  }
  if (pick === 'none') {
    setSoundOverride(slot, 'none');
    if (slot2) setSoundOverride(slot2, 'none');
    return;
  }
  const o = optionsOf(act).find((x) => x.id === pick);
  setSoundOverride(slot, o?.file ? { uri: o.file, sec: o.sec ?? 0.5 } : undefined);
  if (slot2) setSoundOverride(slot2, o?.file2 ? { uri: o.file2, sec: o.sec2 ?? 0.5 } : undefined);
}

function preview(act: Act, option: Option) {
  if (option.id === 'none') return;
  if (option.file) return playUri(option.file);
  const slot = SLOT[act.id];
  if (slot) playOriginal(slot);
}

export function SoundLab() {
  const [on] = useState(enabledNow);
  const insets = useSafeAreaInsets();
  const [acts, setActs] = useState<Act[]>([]);
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [picks, setPicks] = useState<Record<string, string>>(() => {
    if (!on) return {};
    try {
      return JSON.parse(window.localStorage.getItem(PICKS_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [list, setList] = useState(false);
  const [bottom, setBottom] = useState(() => on && window.localStorage.getItem(POS_KEY) === 'bottom');
  const [copied, setCopied] = useState(false);

  // 후보 목록 읽고, 저장해 둔 고른 것 바로 끼우기
  useEffect(() => {
    if (!on) return;
    let alive = true;
    void (async () => {
      try {
        const a: Act[] = await (await fetch(BASE + 'sounds.json')).json();
        const r = await (await fetch(BASE + 'refs.json')).json().catch(() => ({}));
        if (!alive) return;
        setActs(a);
        setRefs(r);
        const saved = JSON.parse(window.localStorage.getItem(PICKS_KEY) || '{}');
        a.forEach((act) => apply(act, saved[act.id]));
      } catch {
        // 후보 파일이 없으면 조용히 (배포판에 안 들어간 경우)
      }
    })();
    return () => {
      alive = false;
    };
  }, [on]);

  // 앱에서 소리가 나면 그 자리를 '방금 난 소리' 로
  useEffect(() => {
    if (!on || acts.length === 0) return;
    return onSoundPlayed((id) => {
      const act = acts.find((a) => SLOT[a.id] === id || SLOT2[a.id] === id);
      if (act) setActiveId(act.id);
    });
  }, [acts, on]);

  const active = useMemo(() => acts.find((a) => a.id === activeId) ?? null, [acts, activeId]);
  if (!on || acts.length === 0) return null;

  const options = active ? optionsOf(active) : [];
  const pickId = active ? (picks[active.id] ?? 'default') : 'default';
  const index = Math.max(
    0,
    options.findIndex((o) => o.id === pickId),
  );

  const choose = (act: Act, optionId: string) => {
    const next = { ...picks, [act.id]: optionId };
    setPicks(next);
    window.localStorage.setItem(PICKS_KEY, JSON.stringify(next));
    apply(act, optionId);
    const o = optionsOf(act).find((x) => x.id === optionId);
    if (o) preview(act, o);
  };
  const step = (dir: 1 | -1) => {
    if (!active) return;
    const n = options.length;
    choose(active, options[(index + dir + n) % n].id);
  };
  const copy = async () => {
    const lines = acts
      .filter((a) => picks[a.id] && picks[a.id] !== 'default')
      .map((a) => {
        const o = optionsOf(a).find((x) => x.id === picks[a.id]);
        return `- ${a.name}: ${o?.label ?? picks[a.id]} [${a.id}/${picks[a.id]}]`;
      });
    const text = '앱에서 고른 소리\n' + (lines.join('\n') || '(아직 바꾼 것 없음 — 전부 지금 앱 소리)');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('복사해서 채팅에 붙여 주세요', text);
    }
  };
  const hint = active
    ? (refs[active.id] || '')
        .replace(/<br>/g, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .split('추천')[0]
        .trim()
    : '';

  const btn = (label: string, onPress: () => void, wide = false) => (
    <Pressable
      key={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minWidth: wide ? 0 : 30,
        height: 28,
        paddingHorizontal: 8,
        borderWidth: 2,
        borderColor: INK,
        backgroundColor: pressed ? '#E3C48F' : '#F6E3B8',
        alignItems: 'center',
        justifyContent: 'center',
      })}>
      <Text style={{ fontSize: 13, color: INK, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 9999 }}>
      {list ? (
        <View
          style={{
            position: 'absolute',
            top: insets.top + 8,
            right: 8,
            bottom: insets.bottom + 8,
            left: 8,
            backgroundColor: '#FFF3D6',
            borderWidth: 2,
            borderColor: INK,
          }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              padding: 8,
              borderBottomWidth: 2,
              borderColor: INK,
              backgroundColor: '#E3C48F',
            }}>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: INK }}>소리 자리 전체 (눌러서 고르기)</Text>
            {btn(copied ? '복사했어요!' : '고른 것 복사', () => void copy(), true)}
            {btn('닫기', () => setList(false), true)}
          </View>
          <ScrollView contentContainerStyle={{ padding: 8, gap: 6 }}>
            {acts.map((a) => {
              const o = optionsOf(a).find((x) => x.id === (picks[a.id] ?? 'default'));
              return (
                <Pressable
                  key={a.id}
                  onPress={() => {
                    setActiveId(a.id);
                    setList(false);
                  }}
                  style={{
                    padding: 8,
                    borderWidth: 1,
                    borderColor: '#C9A46A',
                    backgroundColor: a.id === activeId ? '#FFE9CF' : '#FFFAF0',
                  }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: INK }}>
                    {a.name}
                    {SLOT[a.id] ? '' : '  · 앱에 아직 없음'}
                  </Text>
                  <Text style={{ fontSize: 11, color: SUB, marginTop: 2 }}>{a.where}</Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: picks[a.id] && picks[a.id] !== 'default' ? '#D9622A' : SUB,
                      marginTop: 2,
                    }}>
                    지금: {o?.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View
          style={{
            position: 'absolute',
            left: 6,
            // 위에 둘 땐 오른쪽 메뉴·상점·도감 버튼 줄을 가리지 않게, 아래에 둘 땐 나침반을 가리지 않게
            right: bottom ? 112 : 58,
            ...(bottom ? { bottom: insets.bottom + 4 } : { top: insets.top + 2 }),
            backgroundColor: 'rgba(255,243,214,0.96)',
            borderWidth: 2,
            borderColor: INK,
            padding: 6,
            gap: 4,
          }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ flex: 1, fontSize: 12, color: INK, fontWeight: '700' }} numberOfLines={1}>
              {active ? `방금: ${active.name}` : '소리 고르기 — 앱에서 버튼을 눌러 보세요'}
            </Text>
            {btn('≡', () => setList(true))}
            {btn('↕', () => {
              const next = !bottom;
              setBottom(next);
              window.localStorage.setItem(POS_KEY, next ? 'bottom' : 'top');
            })}
          </View>
          {active ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {btn('◀', () => step(-1))}
                <Pressable onPress={() => preview(active, options[index])} style={{ flex: 1, paddingHorizontal: 4 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      color: options[index].id === 'default' ? SUB : '#D9622A',
                      fontWeight: '700',
                    }}
                    numberOfLines={1}>
                    {index + 1}/{options.length} {options[index].label}
                  </Text>
                  <Text style={{ fontSize: 10, color: SUB }}>누르면 다시 듣기</Text>
                </Pressable>
                {btn('▶', () => step(1))}
              </View>
              {hint ? (
                <Text style={{ fontSize: 10, color: SUB }} numberOfLines={2}>
                  {hint}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      )}
    </View>
  );
}

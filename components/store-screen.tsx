import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenEnter } from '@/components/screen-enter';
import { AssetImageButton } from '@/components/gachi-ui/asset-image-button';
import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { usePlayState } from '@/components/play-state';
import { StoreDetailSheet } from '@/components/store-detail-sheet';
import { StoreGrid } from '@/components/store-grid';
import { StoreHeader } from '@/components/store-header';
import { StorePopup, type StorePopupContent } from '@/components/store-popup';
import { StorePreview } from '@/components/store-preview';
import { storeWire } from '@/components/store-wire';
import type { IslandCell } from '@/constants/island-cells';
import { uiButtons, uiTabs } from '@/constants/ui-assets';
import { wearStageForLevel } from '@/constants/shop-art';
import {
  getStoreProducts,
  STORE_TABS,
  type StorePreviewTab,
  type StoreProduct,
  type StoreTab,
} from '@/constants/store-items';
import { wearSlotOf } from '@/constants/wear-slots';
import { useResponsive } from '@/hooks/use-responsive';
import { shakeCoins } from '@/lib/coin-shake';
import { playSound } from '@/lib/sound';

const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;
const EGG_FACE_BLOCKED = '알이 깨어나면 살 수 있수다';
const EGG_FACE_NOTE = '알은 아직 눈이 없어서, 깨어나면 보여요.';

export function StoreScreen() {
  const { scale, width } = useResponsive();
  const insets = useSafeAreaInsets();
  const { coins, owned, buy, equipped, equip, unequip, growthStage, placed, placeDecor, moveDecor, removeDecor } =
    usePlayState();
  const { place, at } = useLocalSearchParams<{ place?: string; at?: string }>();
  const [handledPlace, setHandledPlace] = useState<string | null>(null);
  const [tab, setTab] = useState<StoreTab>('character');
  const [previewTab, setPreviewTab] = useState<StorePreviewTab>('character');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [popup, setPopup] = useState<StorePopupContent | null>(null);
  const equipRef = useRef(equip);
  const [placingId, setPlacingId] = useState<string | null>(null);
  const layout = placed;

  useEffect(() => {
    equipRef.current = equip;
  }, [equip]);

  const products = useMemo(() => getStoreProducts(tab), [tab]);
  const selected = products.find((product) => product.id === selectedId) ?? null;
  const selectedOwned = selected?.kind === 'item' && owned.includes(selected.id);
  const selectedSlot = selected ? wearSlotOf(selected.id) : null;
  const selectedWorn = selectedSlot != null && equipped[selectedSlot] === selected?.id;
  const selectedWear = selectedOwned && selectedSlot ? (selectedWorn ? 'unequip' : 'equip') : null;
  const isEgg = wearStageForLevel(growthStage.level) === 'egg';
  const eggFace = selectedSlot === 'face' && isEgg;
  const blockedLabel = eggFace && !selectedWorn ? EGG_FACE_BLOCKED : undefined;
  const note = eggFace && selectedWorn ? EGG_FACE_NOTE : undefined;
  const equippedIds = Object.values(equipped).filter((id): id is string => typeof id === 'string');

  const beginPlace = (itemId: string) => {
    setTab('island');
    setPreviewTab('island');
    setSelectedId(null);
    setSheetOpen(false);
    setPlacingId(itemId);
  };

  const placeHere = (itemId: string, cell: IslandCell) => {
    const ok = placed.some((entry) => entry.itemId === itemId)
      ? moveDecor(itemId, cell.x, cell.y)
      : placeDecor(itemId, cell.x, cell.y);
    playSound(ok ? 'place-drop' : 'place-invalid');
    if (!ok) {
      setPopup({ title: '거긴 못 놓수다', message: '다른 칸을 골라 봅서.' });
      return;
    }
    setPlacingId(null);
  };

  const removeHere = (itemId: string) => {
    removeDecor(itemId);
  };

  const placeRequest = place && owned.includes(place) ? `${place}:${at ?? ''}` : null;
  if (placeRequest && placeRequest !== handledPlace) {
    setHandledPlace(placeRequest);
    beginPlace(place as string);
  }

  const toggleWear = (product: StoreProduct) => {
    if (product.kind !== 'item') {
      return;
    }
    const slot = wearSlotOf(product.id);
    if (slot && equipped[slot] === product.id) {
      unequip(product.id);
      setSelectedId(null);
    } else {
      equip(product.id);
    }
    setSheetOpen(false);
  };

  const changeTab = (next: StoreTab) => {
    setTab(next);
    setSelectedId(null);
    setSheetOpen(false);
    setPlacingId(null);
    if (next !== 'coin' && next !== previewTab) {
      setPreviewTab(next);
    }
  };

  const selectProduct = (product: StoreProduct) => {
    setSelectedId(product.id);
    setSheetOpen(true);
  };

  const purchase = (product: StoreProduct) => {
    if (product.kind === 'coin') {
      setPopup({ title: '아직 준비 중이우다', message: '귤코인 사기는 곧 열리쿠다.' });
      return;
    }
    const ok = buy(product.id, product.price);
    playSound(ok ? 'shop-buy' : 'shop-short');
    if (!ok) {
      setPopup(
        owned.includes(product.id)
          ? { title: '이미 이수다', message: '벌써 가진 물건이우다.' }
          : { title: '귤이 모자라우다', message: `귤 ${product.price - coins}개 더 모아 옵서.` },
      );
      // 귤이 모자라면 위 귤 칸을 흔들어 보여 준다 (스타듀: 돈 표시창 흔들림)
      if (!owned.includes(product.id)) shakeCoins();
      return;
    }
    setSheetOpen(false);
    if (product.tab === 'island') {
      setPopup({
        title: `${product.name} 샀수다!`,
        message: '섬에 바로 놓으카마씸?',
        buttons: [
          {
            label: '섬에 놓게',
            onPress: () => beginPlace(product.id),
          },
          { label: '호꼼 이따가', tone: 'beige' },
        ],
      });
      return;
    }
    const canWear = !(wearSlotOf(product.id) === 'face' && isEgg);
    setPopup({
      title: `${product.name} 샀수다!`,
      message: canWear ? '바로 입혀 보카마씸?' : undefined,
      buttons: canWear
        ? [
            { label: '착용허게', onPress: () => equipRef.current(product.id) },
            { label: '호꼼 이따가', tone: 'beige' },
          ]
        : undefined,
    });
  };
  const tabArt: Record<StoreTab, { on: number; off: number }> = {
    character: { on: uiTabs.charOn, off: uiTabs.charOff },
    island: { on: uiTabs.islandOn, off: uiTabs.islandOff },
    coin: { on: uiTabs.coinOn, off: uiTabs.coinOff },
  };
  const tabW = Math.min(scale(128), (width - scale(9)) / STORE_TABS.length);
  const placeTarget = tab === 'island' && selected?.kind === 'item' && selectedOwned ? selected : null;

  return (
    <ScreenEnter style={{ backgroundColor: storeWire.cream }}>
      <View style={{ flex: 1, backgroundColor: storeWire.cream, paddingTop: insets.top }}>
        <StoreHeader />

        <StorePreview
          tab={previewTab}
          selectedItemId={
            selected?.kind === 'item' && !(selected.tab === 'character' && selectedOwned) ? selected.id : null
          }
          layout={layout}
          placingItemId={placingId}
          onPlace={placeHere}
          onCancelPlace={() => setPlacingId(null)}
          onMove={beginPlace}
          onRemove={removeHere}
        />

        {/* 와이어프레임 폴더 탭 (글자가 박힌 탭 그림) + 밑줄 */}
        <View style={{ marginTop: scale(16) }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            {STORE_TABS.map((item) => {
              const active = item.id === tab;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="tab"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    playSound('ui-tap');
                    changeTab(item.id);
                  }}>
                  <Image
                    source={active ? tabArt[item.id].on : tabArt[item.id].off}
                    style={{ width: tabW, height: tabW * (36 / 128), ...crispStyle }}
                    contentFit="fill"
                  />
                </Pressable>
              );
            })}
          </View>
          <View style={{ height: scale(2), backgroundColor: storeWire.line }} />
        </View>

        <View style={{ flex: 1 }}>
          <StoreGrid
            products={products}
            selectedId={selectedId}
            ownedIds={owned}
            equippedIds={equippedIds}
            dimmedIds={
              isEgg ? products.filter((product) => wearSlotOf(product.id) === 'face').map((product) => product.id) : []
            }
            dimmedLabel="깨어나면"
            onSelect={selectProduct}
            footer={tab === 'coin' ? <CoinInfo /> : null}
          />
        </View>

        {/* 섬 꾸미기(D19): 아래 고정 줄에 '설치허게'. 가진 장식을 고르면 눌린다 (칸 고르는 중엔 배치 줄이 대신 뜸) */}
        {tab === 'island' && !placingId ? (
          <View
            style={{
              borderTopWidth: scale(2),
              borderTopColor: storeWire.line,
              backgroundColor: '#F0E0C0',
              alignItems: 'center',
              paddingTop: scale(18),
              paddingBottom: Math.max(insets.bottom, scale(18)),
            }}>
            <AssetImageButton
              source={uiButtons.greenPlace}
              label="설치허게"
              width={136}
              height={40}
              disabled={!placeTarget}
              onPress={() => {
                if (!placeTarget) {
                  return;
                }
                // 상점 미리보기 안에서 바로 칸을 골라 놓는다 (#51 섬 배치)
                beginPlace(placeTarget.id);
              }}
            />
          </View>
        ) : null}

        <StoreDetailSheet
          product={sheetOpen ? selected : null}
          owned={selectedOwned}
          wear={selectedWear}
          place={
            selectedOwned && selected?.tab === 'island'
              ? layout.some((entry) => entry.itemId === selected.id)
                ? 'move'
                : 'place'
              : null
          }
          onPlace={(product) => beginPlace(product.id)}
          blockedLabel={blockedLabel}
          note={note}
          onClose={() => setSheetOpen(false)}
          onPurchase={purchase}
          onWear={toggleWear}
        />
        <StorePopup content={popup} onClose={() => setPopup(null)} />
      </View>
    </ScreenEnter>
  );
}

/** 귤코인 사기(D20) 아래 안내 상자 */
function CoinInfo() {
  const { scale } = useResponsive();
  return (
    <View
      style={{
        // 와이어프레임 D20: 상자 y 620 · 높이 72 · 진한 테두리 2, 글자 12 (줄 간격 20)
        marginTop: scale(14),
        borderWidth: scale(2),
        borderColor: storeWire.ink,
        borderRadius: scale(4),
        backgroundColor: '#FCF4E4',
        paddingHorizontal: scale(14),
        paddingTop: scale(12),
        paddingBottom: scale(20),
      }}>
      <GalmuriText size={12} color="#47372A" style={{ lineHeight: scale(20) }}>
        귤코인은 꾸미기 전용이에요. 귤새와 섬을 키우는 경험치는 걷기·봉그깅 같은 가치 행동으로만 모아요.
      </GalmuriText>
    </View>
  );
}

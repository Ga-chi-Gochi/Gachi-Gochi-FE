import { Image } from 'expo-image';
import { type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { StoreProductArt } from '@/components/store-product-image';
import { storeWire } from '@/components/store-wire';
import type { StoreProduct } from '@/constants/store-items';
import { uiWire } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { snapWireUnit } from '@/lib/pixel-snap';

const COLUMNS = 3;
/** 와이어프레임 카드(112×132): 그림칸 가운데 y55, 이름칸 가운데 y113. 가격은 카드 밑 가운데 */
const CARD = { width: 112, height: 132, gap: 14, art: 64, artTop: 23, nameTop: 104, nameHeight: 18, priceHeight: 30, rowGap: 10 };
const DIM_OPACITY = 0.45;
const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

/** 화면 폭에 맞춘 카드 배율 (393pt 화면에서 1) */
export function useStoreUnit() {
  const { factor, width } = useResponsive();
  // 도트 한 칸이 기기 픽셀 정수배가 되게 맞춘다 (안 그러면 카드 테두리가 들쭉날쭉 깨진다)
  return snapWireUnit(Math.min(factor, width / 393));
}

export function StoreGrid({
  products,
  selectedId,
  ownedIds,
  equippedIds = [],
  dimmedIds = [],
  dimmedLabel,
  onSelect,
  footer,
}: {
  products: StoreProduct[];
  selectedId: string | null;
  ownedIds: string[];
  equippedIds?: string[];
  dimmedIds?: string[];
  dimmedLabel?: string;
  onSelect: (product: StoreProduct) => void;
  footer?: ReactNode;
}) {
  const u = useStoreUnit();
  const cardW = CARD.width * u;
  const gap = CARD.gap * u;
  // 줄 폭을 고정하고 가운데 둔다 (웹 스크롤 막대가 폭을 먹어도 3칸 유지)
  const rowWidth = Math.floor(cardW * COLUMNS + gap * (COLUMNS - 1)) + 1;

  if (products.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 * u }}>
        <GalmuriText size={13} color={storeWire.sub} center>
          아직 준비된 상품이 없어요.
        </GalmuriText>
      </View>
    );
  }

  return (
    // 스크롤 막대를 숨긴다: 웹에서 막대가 폭을 먹으면 칸이 위 미리보기·탭보다 왼쪽으로 치우친다
    <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', paddingTop: 16 * u, paddingBottom: 24 * u, gap: 16 * u }}>
      <View style={{ width: rowWidth, flexDirection: 'row', flexWrap: 'wrap', columnGap: gap, rowGap: CARD.rowGap * u }}>
        {products.map((product) => {
          const selected = product.id === selectedId;
          const has = product.kind === 'item' && ownedIds.includes(product.id);
          const worn = has && equippedIds.includes(product.id);
          const dimmed = dimmedIds.includes(product.id);
          return (
            <Pressable
              key={product.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${product.name}, ${product.priceLabel}${worn ? ', 착용 중' : has ? ', 보유 중' : ''}`}
              onPress={() => onSelect(product)}
              style={({ pressed }) => ({ width: cardW, opacity: pressed ? 0.85 : 1 })}>
              <View style={{ width: cardW, height: CARD.height * u }}>
                <Image
                  source={selected ? uiWire.cardProductSelected : uiWire.cardProduct}
                  style={{ position: 'absolute', width: cardW, height: CARD.height * u, ...crispStyle }}
                  contentFit="fill"
                />
                <View
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: CARD.artTop * u,
                    height: CARD.art * u,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: dimmed ? DIM_OPACITY : 1,
                  }}>
                  <StoreProductArt product={product} size={CARD.art * u} />
                </View>
                <View style={{ position: 'absolute', left: 4 * u, right: 4 * u, top: CARD.nameTop * u, height: CARD.nameHeight * u, justifyContent: 'center' }}>
                  <GalmuriText size={11} center numberOfLines={1} color={dimmed ? storeWire.sub : storeWire.ink}>
                    {product.name}
                  </GalmuriText>
                </View>
              </View>
              <View style={{ height: CARD.priceHeight * u, alignItems: 'center', justifyContent: 'center' }}>
                {dimmed && !worn ? (
                  <GalmuriText size={10} color={storeWire.sub} center>
                    {dimmedLabel}
                  </GalmuriText>
                ) : has ? (
                  <GalmuriText size={11} color={worn ? '#E0782A' : storeWire.sub} center>
                    {worn ? '착용 중' : '보유 중'}
                  </GalmuriText>
                ) : (
                  <StoreWirePrice product={product} />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
      {footer ? <View style={{ width: rowWidth }}>{footer}</View> : null}
    </ScrollView>
  );
}

/** 카드 밑 가격: 귤 아이콘 + 숫자, 귤코인 묶음은 원화 */
function StoreWirePrice({ product }: { product: StoreProduct }) {
  const u = useStoreUnit();
  if (product.kind === 'coin') {
    return (
      <GalmuriText size={12} center>
        {product.priceLabel}
      </GalmuriText>
    );
  }
  return (
    <View accessible accessibilityLabel={product.priceLabel} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 * u }}>
      <Image source={uiWire.coinS} style={{ width: 18 * u, height: 20 * u, ...crispStyle }} contentFit="fill" />
      <GalmuriText size={12}>{product.price}</GalmuriText>
    </View>
  );
}

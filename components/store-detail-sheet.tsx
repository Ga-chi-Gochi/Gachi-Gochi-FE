import { useState } from 'react';
import { Modal, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { StoreProductArt } from '@/components/store-product-image';
import { StoreWireBackdrop, StoreWireButton, StoreWirePanel, storeWire } from '@/components/store-wire';
import type { StoreProduct } from '@/constants/store-items';
import { galmuri } from '@/constants/gachi-ui';
import { useResponsive } from '@/hooks/use-responsive';

/** 상품을 고르면 뜨는 창 (D17): 내용·순서는 그대로, 판·버튼만 와이어프레임 도트 모양 */
export function StoreDetailSheet({
  product,
  owned,
  wear = null,
  place = null,
  blockedLabel,
  note,
  onClose,
  onPurchase,
  onWear,
  onPlace,
}: {
  product: StoreProduct | null;
  owned: boolean;
  wear?: 'equip' | 'unequip' | null;
  place?: 'place' | 'move' | null;
  blockedLabel?: string;
  note?: string;
  onClose: () => void;
  onPurchase: (product: StoreProduct) => void;
  onWear?: (product: StoreProduct) => void;
  onPlace?: (product: StoreProduct) => void;
}) {
  const { scale } = useResponsive();
  const [shown, setShown] = useState<StoreProduct | null>(product);

  if (product && product !== shown) {
    setShown(product);
  }
  // 창이 닫히며 사라지는 동안에는 마지막 상태로 그린다.
  // ('벗게' 를 누르면 창이 닫히는데, 그 사이 고른 물건이 풀려 버튼이 잠깐 '사게' 로 바뀌어 보였다)
  const live = { owned, wear, place, blockedLabel, note };
  const [frozen, setFrozen] = useState(live);
  if (
    product &&
    (frozen.owned !== owned ||
      frozen.wear !== wear ||
      frozen.place !== place ||
      frozen.blockedLabel !== blockedLabel ||
      frozen.note !== note)
  ) {
    setFrozen(live);
  }
  const view = product ? live : frozen;

  const action = () => {
    if (!shown) {
      return null;
    }
    if (view.blockedLabel) {
      return <StoreWireButton label={view.blockedLabel} disabled />;
    }
    if (view.wear && onWear) {
      return <StoreWireButton label={view.wear === 'unequip' ? '벗게' : '착용허게'} onPress={() => onWear(shown)} />;
    }
    if (view.place && onPlace) {
      return <StoreWireButton label={view.place === 'move' ? '옮기게' : '섬에 놓게'} onPress={() => onPlace(shown)} />;
    }
    if (view.owned) {
      return <StoreWireButton label="이미 이수다" disabled />;
    }
    if (shown.kind === 'coin') {
      return <StoreWireButton label={`사게 ${shown.priceLabel}`} onPress={() => onPurchase(shown)} />;
    }
    return <StoreWireButton label="사게" coin={shown.price} onPress={() => onPurchase(shown)} />;
  };

  return (
    <Modal visible={product !== null} transparent animationType="fade" onRequestClose={onClose}>
      {shown ? (
        <StoreWireBackdrop>
          <StoreWirePanel>
            <View
              style={{
                width: scale(92),
                height: scale(92),
                borderWidth: scale(2),
                borderColor: storeWire.ink,
                borderRadius: scale(4),
                backgroundColor: storeWire.box,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <StoreProductArt product={shown} size={scale(72)} />
            </View>
            <GalmuriText size={15} bold center style={{ fontFamily: galmuri.bold }}>
              {shown.name}
            </GalmuriText>
            <GalmuriText size={11} center color={storeWire.sub} style={{ lineHeight: scale(17) }}>
              {shown.description}
            </GalmuriText>
            {view.note ? (
              <GalmuriText size={11} center>
                {view.note}
              </GalmuriText>
            ) : null}
            <View style={{ alignSelf: 'stretch', gap: scale(12), marginTop: scale(4) }}>
              {action()}
              <StoreWireButton label="닫게" kind="secondary" onPress={onClose} />
            </View>
          </StoreWirePanel>
        </StoreWireBackdrop>
      ) : null}
    </Modal>
  );
}

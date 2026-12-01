import { Modal, View } from 'react-native';

import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { StoreWireBackdrop, StoreWireButton, StoreWirePanel, storeWire } from '@/components/store-wire';
import { galmuri } from '@/constants/gachi-ui';
import { useResponsive } from '@/hooks/use-responsive';

export type StorePopupButton = { label: string; tone?: 'green' | 'beige'; onPress?: () => void };

export type StorePopupContent = { title: string; message?: string; buttons?: StorePopupButton[] };

/** 상점 알림 창 (D18 '샀수다!' 등): 지금처럼 창이 뜨고, 판·버튼만 와이어프레임 도트 모양 */
export function StorePopup({ content, onClose }: { content: StorePopupContent | null; onClose: () => void }) {
  const { scale } = useResponsive();
  const buttons = content?.buttons?.length ? content.buttons : [{ label: '알았수다' }];

  return (
    <Modal visible={content !== null} transparent animationType="fade" onRequestClose={onClose}>
      {content ? (
        <StoreWireBackdrop>
          <StoreWirePanel>
            <GalmuriText size={16} bold center style={{ marginTop: scale(2), fontFamily: galmuri.bold }}>
              {content.title}
            </GalmuriText>
            {content.message ? (
              <GalmuriText size={12} center color={storeWire.sub} style={{ lineHeight: scale(18) }}>
                {content.message}
              </GalmuriText>
            ) : null}
            <View style={{ alignSelf: 'stretch', gap: scale(12), marginTop: scale(6) }}>
              {buttons.map((button) => (
                <StoreWireButton
                  key={button.label}
                  label={button.label}
                  kind={button.tone === 'beige' ? 'secondary' : 'primary'}
                  onPress={() => {
                    onClose();
                    button.onPress?.();
                  }}
                />
              ))}
            </View>
          </StoreWirePanel>
        </StoreWireBackdrop>
      ) : null}
    </Modal>
  );
}

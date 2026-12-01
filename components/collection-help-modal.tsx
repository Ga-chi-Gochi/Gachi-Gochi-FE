import { Modal, Pressable, View } from 'react-native';

import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { WalkButton } from '@/components/walking/walk-wide-button';
import { COLLECTION_TEXT } from '@/constants/collection';
import { pixel } from '@/constants/pixel-theme';
import { useResponsive } from '@/hooks/use-responsive';
import { playSound } from '@/lib/sound';

export function CollectionHelpModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { scale } = useResponsive();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: scale(24) }}>
        <Pressable
          accessibilityLabel="닫기"
          onPress={() => {
            playSound('ui-back');
            onClose();
          }}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: walkColor.dim }}
        />
        <View
          style={{
            width: '100%',
            maxWidth: scale(360),
            gap: scale(12),
            padding: scale(16),
            backgroundColor: walkColor.panel,
            borderWidth: scale(pixel.border),
            borderColor: walkColor.black,
          }}>
          <WalkText size={18}>{COLLECTION_TEXT.helpTitle}</WalkText>
          <WalkText size={13} color={walkColor.grayText} style={{ lineHeight: scale(19) }}>
            {COLLECTION_TEXT.help}
          </WalkText>
          <WalkButton label={COLLECTION_TEXT.helpOk} onPress={onClose} height={42} textSize={14} />
        </View>
      </View>
    </Modal>
  );
}

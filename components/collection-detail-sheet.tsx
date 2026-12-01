import { useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { kitColor, WirePixelBox } from '@/components/gachi-ui/wire-kit';
import { CollectionImage } from '@/components/collection-image';
import { CollectionTags } from '@/components/collection-tags';
import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import {
  COLLECTION_TEXT,
  formatCollectionNo,
  isCollectionDiscovered,
  type CollectionEntry,
  type CollectionProgress,
} from '@/constants/collection';
import { useResponsive } from '@/hooks/use-responsive';
import { useWireUnit } from '@/hooks/use-wire-unit';
import { playSound } from '@/lib/sound';
import { useSheetMotion } from '@/components/sheet-motion';

const CLOSE_DOTS = [0, 1, 2, 3, 4];

function CloseButton({ onPress }: { onPress: () => void }) {
  const close = () => {
    playSound('ui-back');
    onPress();
  };
  const { scale } = useResponsive();
  const size = scale(36);
  const border = scale(2);
  const shade = scale(4);
  const dot = scale(2);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="닫기"
      onPress={close}
      hitSlop={8}
      style={({ pressed }) => ({ transform: [{ translateY: pressed ? shade / 2 : 0 }] })}>
      {({ pressed }) => (
        <View
          style={{
            width: size,
            height: size,
            borderWidth: border,
            borderColor: walkColor.black,
            backgroundColor: walkColor.beige,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: pressed ? shade / 2 : shade,
              backgroundColor: walkColor.beigeShadow,
            }}
          />
          <View style={{ width: dot * 5, height: dot * 5, marginBottom: shade / 2 }}>
            {CLOSE_DOTS.map((i) => (
              <View
                key={`a${i}`}
                style={{
                  position: 'absolute',
                  left: dot * i,
                  top: dot * i,
                  width: dot,
                  height: dot,
                  backgroundColor: walkColor.beigeText,
                }}
              />
            ))}
            {CLOSE_DOTS.map((i) => (
              <View
                key={`b${i}`}
                style={{
                  position: 'absolute',
                  left: dot * (4 - i),
                  top: dot * i,
                  width: dot,
                  height: dot,
                  backgroundColor: walkColor.beigeText,
                }}
              />
            ))}
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function CollectionDetailSheet({
  entry,
  progress,
  onClose,
}: {
  entry: CollectionEntry | null;
  progress: CollectionProgress;
  onClose: () => void;
}) {
  const { scale, height } = useResponsive();
  const u = useWireUnit();
  const insets = useSafeAreaInsets();
  // 닫히는 동안에도 내용이 보이게 마지막으로 연 항목을 들고 있는다
  const [shown, setShown] = useState(entry);
  if (entry && entry !== shown) setShown(entry);
  const motion = useSheetMotion(entry !== null);
  const discovered = shown ? isCollectionDiscovered(shown, progress) : false;

  return (
    <Modal visible={motion.visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View
          pointerEvents="box-none"
          style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }, motion.backdropStyle]}>
          <Pressable
            accessibilityLabel="닫기"
            onPress={() => {
              playSound('ui-back');
              onClose();
            }}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: walkColor.dim }}
          />
        </Animated.View>
        {shown ? (
          <Animated.View style={motion.sheetStyle}>
            <View
              style={{
                maxHeight: height * 0.85,
                // 키트처럼 도트 한 칸 외곽선 + 크림 바탕 (예전 굵은 검은 테두리 대신)
                backgroundColor: kitColor.fill,
                borderTopWidth: u * 2,
                borderLeftWidth: u * 2,
                borderRightWidth: u * 2,
                borderColor: kitColor.outline,
                paddingTop: scale(12),
                paddingBottom: insets.bottom + scale(16),
              }}>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: scale(12) }}>
                <CloseButton onPress={onClose} />
              </View>
              <ScrollView
                contentContainerStyle={{ paddingHorizontal: scale(20), gap: scale(10), alignItems: 'center' }}>
                <CollectionImage entry={shown} discovered={discovered} size={scale(160)} />
                <WalkText size={12} color={walkColor.grayText} center>
                  {formatCollectionNo(shown.no)}
                </WalkText>
                <WalkText size={20} center color={discovered ? walkColor.ink : walkColor.grayText}>
                  {discovered ? shown.name : COLLECTION_TEXT.unknownName}
                </WalkText>
                {discovered ? (
                  <>
                    <CollectionTags tags={shown.tags} center />
                    <View style={{ alignSelf: 'stretch', gap: scale(4), marginTop: scale(6) }}>
                      <WalkText size={14}>{COLLECTION_TEXT.description}</WalkText>
                      <WalkText size={13} regular color={walkColor.grayText} style={{ lineHeight: scale(19) }}>
                        {shown.description}
                      </WalkText>
                    </View>
                  </>
                ) : (
                  <WalkText size={14} color={walkColor.grayText} center>
                    {COLLECTION_TEXT.notMet}
                  </WalkText>
                )}
                <WirePixelBox
                  fill={kitColor.light}
                  highlight={kitColor.line}
                  style={{ alignSelf: 'stretch', gap: scale(4), marginTop: scale(6), padding: scale(12) }}>
                  <WalkText size={14}>{discovered ? COLLECTION_TEXT.howToGet : COLLECTION_TEXT.hint}</WalkText>
                  <WalkText size={13} regular color={walkColor.grayText} style={{ lineHeight: scale(19) }}>
                    {shown.howToGet}
                  </WalkText>
                </WirePixelBox>
              </ScrollView>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

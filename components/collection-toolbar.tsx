import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { kitColor, WireBubble, WireButton, WirePixelBox } from '@/components/gachi-ui/wire-kit';
import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { COLLECTION_SORT_OPTIONS, COLLECTION_TEXT, type CollectionSort } from '@/constants/collection';
import { galmuri } from '@/constants/gachi-ui';
import { useResponsive } from '@/hooks/use-responsive';
import { playSound } from '@/lib/sound';

export function CollectionToolbar({
  query,
  onChangeQuery,
  sort,
  onChangeSort,
}: {
  query: string;
  onChangeQuery: (value: string) => void;
  sort: CollectionSort;
  onChangeSort: (value: CollectionSort) => void;
}) {
  const { scale } = useResponsive();
  const [open, setOpen] = useState(false);
  const selected = COLLECTION_SORT_OPTIONS.find((option) => option.value === sort) ?? COLLECTION_SORT_OPTIONS[0];

  return (
    <View style={{ gap: scale(8), zIndex: 10 }}>
      {/* 키트 입력칸(input-field)과 같은 모양: 도트 한 칸 외곽선 + 윗줄 그늘 + 밝은 크림 */}
      <WirePixelBox
        fill={kitColor.light}
        highlight={kitColor.line}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: scale(6),
          minHeight: scale(42),
          paddingHorizontal: scale(12),
        }}>
        <MaterialIcons name="search" size={scale(18)} color={walkColor.ink} />
        <TextInput
          value={query}
          onChangeText={onChangeQuery}
          placeholder={COLLECTION_TEXT.searchPlaceholder}
          placeholderTextColor={walkColor.grayText}
          returnKeyType="search"
          style={{
            flex: 1,
            position: 'relative',
            zIndex: 1,
            color: walkColor.ink,
            fontSize: scale(13),
            fontFamily: galmuri.regular,
            paddingVertical: scale(8),
          }}
        />
        {query ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="검색어 지우기"
            onPress={() => onChangeQuery('')}
            hitSlop={8}>
            <MaterialIcons name="close" size={scale(18)} color={walkColor.ink} />
          </Pressable>
        ) : null}
      </WirePixelBox>

      <View style={{ alignSelf: 'flex-end' }}>
        <WireButton
          label={`${selected.label} ${open ? '▴' : '▾'}`}
          tone="beige"
          size="small"
          onPress={() => setOpen((prev) => !prev)}
        />
        {open ? (
          <WireBubble
            style={{
              position: 'absolute',
              top: scale(34),
              right: 0,
              minWidth: scale(160),
              paddingVertical: scale(4),
              paddingHorizontal: scale(4),
              elevation: 6,
            }}>
            {COLLECTION_SORT_OPTIONS.map((option) => {
              const active = option.value === sort;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    playSound('ui-tap');
                    onChangeSort(option.value);
                    setOpen(false);
                  }}
                  style={{
                    paddingHorizontal: scale(12),
                    paddingVertical: scale(10),
                    backgroundColor: active ? kitColor.fill : 'transparent',
                  }}>
                  <WalkText size={12}>{option.label}</WalkText>
                </Pressable>
              );
            })}
          </WireBubble>
        ) : null}
      </View>
    </View>
  );
}

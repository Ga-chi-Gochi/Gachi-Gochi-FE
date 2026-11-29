import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import { COLLECTION_SORT_OPTIONS, COLLECTION_TEXT, type CollectionSort } from '@/constants/collection';
import { galmuri } from '@/constants/gachi-ui';
import { pixel } from '@/constants/pixel-theme';
import { useResponsive } from '@/hooks/use-responsive';

const ACTIVE_BG = '#FFE2C7';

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
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: scale(6),
          minHeight: scale(44),
          paddingHorizontal: scale(10),
          backgroundColor: walkColor.white,
          borderWidth: scale(pixel.border),
          borderColor: walkColor.black,
        }}>
        <MaterialIcons name="search" size={scale(20)} color={walkColor.ink} />
        <TextInput
          value={query}
          onChangeText={onChangeQuery}
          placeholder={COLLECTION_TEXT.searchPlaceholder}
          placeholderTextColor={walkColor.grayText}
          returnKeyType="search"
          style={{ flex: 1, color: walkColor.ink, fontSize: scale(14), fontFamily: galmuri.bold, paddingVertical: scale(8) }}
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel="검색어 지우기" onPress={() => onChangeQuery('')} hitSlop={8}>
            <MaterialIcons name="close" size={scale(18)} color={walkColor.ink} />
          </Pressable>
        ) : null}
      </View>

      <View style={{ alignSelf: 'flex-end' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`정렬: ${selected.label}`}
          onPress={() => setOpen((prev) => !prev)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: scale(4),
            minHeight: scale(36),
            paddingHorizontal: scale(10),
            backgroundColor: walkColor.white,
            borderWidth: scale(2),
            borderColor: walkColor.black,
          }}>
          <WalkText size={12}>{selected.label}</WalkText>
          <MaterialIcons name={open ? 'arrow-drop-up' : 'arrow-drop-down'} size={scale(20)} color={walkColor.ink} />
        </Pressable>
        {open ? (
          <View
            style={{
              position: 'absolute',
              top: scale(40),
              right: 0,
              minWidth: scale(160),
              backgroundColor: walkColor.white,
              borderWidth: scale(2),
              borderColor: walkColor.black,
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
                    onChangeSort(option.value);
                    setOpen(false);
                  }}
                  style={{
                    paddingHorizontal: scale(12),
                    paddingVertical: scale(10),
                    backgroundColor: active ? ACTIVE_BG : walkColor.white,
                  }}>
                  <WalkText size={12}>{option.label}</WalkText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

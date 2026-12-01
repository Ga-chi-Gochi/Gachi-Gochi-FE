import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, View } from 'react-native';

import { CollectionCard } from '@/components/collection-card';
import { CollectionDetailSheet } from '@/components/collection-detail-sheet';
import { CollectionHelpModal } from '@/components/collection-help-modal';
import { CollectionToolbar } from '@/components/collection-toolbar';
import { PixelScreen } from '@/components/pixel/pixel-ui';
import { storeWire } from '@/components/store-wire';
import { walkColor } from '@/components/walking/walk-assets';
import { WalkText } from '@/components/walking/walk-text';
import {
  COLLECTION_ENTRIES,
  COLLECTION_TEXT,
  isCollectionCurrent,
  isCollectionDiscovered,
  sortCollection,
  type CollectionEntry,
  type CollectionSort,
} from '@/constants/collection';
import { ISLAND_HOME } from '@/constants/routes';
import { useCollectionProgress } from '@/hooks/use-collection-progress';
import { useResponsive } from '@/hooks/use-responsive';
import { snapArt } from '@/lib/pixel-snap';
import { playSound } from '@/lib/sound';

const WIDE_SCREEN_WIDTH = 600;
const BUTTON_ART_PIXELS = 32;
const SHOP_ROUTE = '/(tabs)/shop' as Href;
const crispStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

export default function CollectionScreen() {
  const { scale, width } = useResponsive();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const progress = useCollectionProgress();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<CollectionSort>('no-asc');
  const [selected, setSelected] = useState<CollectionEntry | null>(null);
  const [helpVisible, setHelpVisible] = useState(false);

  const columns = width >= WIDE_SCREEN_WIDTH ? 3 : 2;
  const horizontalPadding = scale(16);
  const gap = scale(10);
  const cardWidth = Math.floor((width - horizontalPadding * 2 - gap * (columns - 1)) / columns);
  const button = snapArt(scale(40), BUTTON_ART_PIXELS);

  const discoveredCount = COLLECTION_ENTRIES.filter((entry) => isCollectionDiscovered(entry, progress)).length;

  const entries = useMemo(() => {
    const keyword = query.trim();
    const filtered = keyword
      ? COLLECTION_ENTRIES.filter((entry) => isCollectionDiscovered(entry, progress) && entry.name.includes(keyword))
      : COLLECTION_ENTRIES;
    return sortCollection(filtered, sort, progress);
  }, [query, sort, progress]);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(from === 'store' ? SHOP_ROUTE : ISLAND_HOME);
    }
  };

  return (
    <PixelScreen sky={false} background={storeWire.cream}>
      <View
        style={{
          height: button + scale(16),
          paddingHorizontal: scale(16),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center' }}>
          <WalkText size={20} center>
            {COLLECTION_TEXT.title}
          </WalkText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={from === 'store' ? '상점으로 돌아가기' : '섬으로 돌아가기'}
          hitSlop={4}
          onPress={() => {
            playSound('ui-back');
            goBack();
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
          <Image
            source={require('@/assets/ui/walking/walk-btn-back.png')}
            style={{ width: button, height: button, ...crispStyle }}
            contentFit="fill"
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="도감 도움말"
          hitSlop={4}
          onPress={() => {
            playSound('ui-tap');
            setHelpVisible(true);
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
          <Image
            source={require('@/assets/ui/collection/collection-btn-help.png')}
            style={{ width: button, height: button, ...crispStyle }}
            contentFit="fill"
          />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: horizontalPadding, gap: scale(8), zIndex: 10 }}>
        <CollectionToolbar query={query} onChangeQuery={setQuery} sort={sort} onChangeSort={setSort} />
        <WalkText size={13} color={walkColor.grayText}>
          {COLLECTION_TEXT.count(COLLECTION_ENTRIES.length, discoveredCount)}
        </WalkText>
      </View>

      <FlatList
        key={columns}
        data={entries}
        numColumns={columns}
        keyExtractor={(entry) => String(entry.no)}
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={{ gap }}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scale(10),
          paddingBottom: scale(24),
          gap,
        }}
        ListEmptyComponent={
          <View style={{ paddingVertical: scale(40) }}>
            <WalkText size={13} color={walkColor.grayText} center>
              {COLLECTION_TEXT.emptySearch}
            </WalkText>
          </View>
        }
        renderItem={({ item }) => {
          const discovered = isCollectionDiscovered(item, progress);
          return (
            <CollectionCard
              entry={item}
              width={cardWidth}
              discovered={discovered}
              current={discovered && isCollectionCurrent(item, progress)}
              onPress={setSelected}
            />
          );
        }}
      />

      <CollectionDetailSheet entry={selected} progress={progress} onClose={() => setSelected(null)} />
      <CollectionHelpModal visible={helpVisible} onClose={() => setHelpVisible(false)} />
    </PixelScreen>
  );
}

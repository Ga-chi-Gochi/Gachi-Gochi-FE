import { useMemo } from 'react';

import { usePlayState } from '@/components/play-state';
import { collectionStageForLevel, type CollectionProgress } from '@/constants/collection';

export function useCollectionProgress(): CollectionProgress {
  const { growthStage, growthReveal } = usePlayState();
  const level = growthReveal ? growthReveal.from.level : growthStage.level;
  return useMemo(() => ({ gyulsae: collectionStageForLevel(level) }), [level]);
}

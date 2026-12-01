import { router, type Href } from 'expo-router';

import { ISLAND_HOME } from '@/constants/routes';

/**
 * 섬 홈으로 돌아간다. 스택에 섬이 이미 있으면 그 화면까지 되돌아가고(새로 쌓지 않음), 없으면 섬을 연다.
 * 예전처럼 `router.replace(ISLAND_HOME)` 을 쓰면 섬 화면이 하나 더 쌓여, 섬 게임이 여러 개 동시에 돌았다.
 */
export function goIslandHome(params?: Record<string, string>) {
  const href = (params ? { pathname: ISLAND_HOME as string, params } : ISLAND_HOME) as Href;
  router.dismissTo(href);
}

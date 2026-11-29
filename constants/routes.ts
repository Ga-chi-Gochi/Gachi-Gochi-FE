import type { Href } from 'expo-router';

/** Main island tab home — use after stack flows (걷기, 봉그깅 등).
 * `/(tabs)` 나 `/` 로 가면 웰컴(index)과 URL이 겹쳐 네이티브에서 웰컴으로 튕긴다.
 * 섬은 항상 이 경로로만 들어간다.
 */
export const ISLAND_HOME = '/(tabs)/island' as Href;

/** 서쪽 숲 탐험 보내기 (다마고치형) */
export const EXPLORE_ROUTE = '/explore' as Href;

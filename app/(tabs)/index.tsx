import { Redirect } from 'expo-router';

import { ISLAND_HOME } from '@/constants/routes';

/** 탭 그룹 기본 경로 → 섬 화면으로 보낸다 */
export default function TabsIndex() {
  return <Redirect href={ISLAND_HOME} />;
}

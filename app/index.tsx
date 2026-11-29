import { Redirect, type Href } from 'expo-router';

/** 앱 진입점. 웰컴은 /welcome, 섬 홈은 /(tabs)/island 로 분리한다 (네이티브에서 / 충돌 방지). */
export default function Index() {
  return <Redirect href={'/welcome' as Href} />;
}

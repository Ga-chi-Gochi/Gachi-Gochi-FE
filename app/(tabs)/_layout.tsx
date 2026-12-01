import { Tabs } from 'expo-router';

export const unstable_settings = {
  initialRouteName: 'island',
};

/** 하단 탭은 나중에. 지금은 나침반 FAB 중심 (와이어프레임 5C) */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
        // 섬 ↔ 상점: 페이지가 바뀌는 느낌 대신 짧게 겹쳐 페이드
        animation: 'fade',
      }}>
      <Tabs.Screen name="island" options={{ title: '섬' }} />
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="shop" options={{ title: '상점' }} />
      <Tabs.Screen name="quest" options={{ title: '퀘스트' }} />
      <Tabs.Screen name="inventory" options={{ title: '인벤토리' }} />
    </Tabs>
  );
}

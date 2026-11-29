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
      }}>
      <Tabs.Screen name="island" options={{ title: '섬' }} />
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="shop" options={{ title: '상점' }} />
      <Tabs.Screen name="quest" options={{ title: '퀘스트' }} />
      <Tabs.Screen name="inventory" options={{ title: '인벤토리' }} />
    </Tabs>
  );
}

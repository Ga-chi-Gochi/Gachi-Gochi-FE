import * as Network from 'expo-network';

// 봉그깅 판별은 서버(Supabase → Gemini)가 하므로 인터넷이 없으면 인증할 수 없다.
// (예전에는 '이 기기에서만 인증' 창을 띄웠지만, 서버 연결 뒤로는 막고 안내만 한다.)
export async function canReachServer(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return !(state.isConnected === false || state.isInternetReachable === false);
  } catch {
    // 상태를 모르면 보내 보고, 실패하면 인식 화면에서 '인터넷 연결 확인'을 띄운다
    return true;
  }
}

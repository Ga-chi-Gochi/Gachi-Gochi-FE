import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// 백엔드(Supabase) 연결. 값은 .env 의 EXPO_PUBLIC_SUPABASE_URL · EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
// publishable 키는 앱에 들어가도 되는 키다(권한은 서버의 RLS·함수가 막는다). 시크릿 키는 절대 넣지 않는다.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export class MissingServerConfigError extends Error {}
export class ServerSignInError extends Error {}

let client: SupabaseClient | null = null;

// 웹 정적 빌드(서버에서 미리 그리기) 중에는 저장소가 없으므로, 처음 쓸 때 만든다.
export function getSupabase(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new MissingServerConfigError('EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set');
  }
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    if (Platform.OS !== 'web') {
      // 앱이 화면에 있을 때만 로그인 토큰을 자동으로 새로 받는다.
      AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          void client?.auth.startAutoRefresh();
        } else {
          void client?.auth.stopAutoRefresh();
        }
      });
    }
  }
  return client;
}

let signingIn: Promise<Session> | null = null;

// 로그인 화면 없이 쓰는 익명 로그인 (MVP). 처음 한 번만 서버에 사용자를 만들고, 이후에는 폰에 저장된 로그인을 쓴다.
// 앱을 지우면 로그인도 지워져서 새 사용자가 된다.
export function ensureSignedIn(): Promise<Session> {
  signingIn ??= (async () => {
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      return data.session;
    }
    const { data: signed, error } = await supabase.auth.signInAnonymously();
    if (error || !signed.session) {
      throw new ServerSignInError(error?.message ?? 'anonymous sign-in returned no session');
    }
    return signed.session;
  })().finally(() => {
    signingIn = null;
  });
  return signingIn;
}

// 서버가 로그인을 받아 주지 않을 때(401) 폰에 저장된 로그인을 지운다. 다음 요청에서 새로 로그인한다.
export async function forgetSession() {
  try {
    await getSupabase().auth.signOut({ scope: 'local' });
  } catch {
    // 지우지 못해도 다음 요청에서 다시 시도한다
  }
}

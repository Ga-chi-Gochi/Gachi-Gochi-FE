import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { BonggingLocationSource } from '@/lib/bongging-certification';
import type { BonggingItem, BonggingVerification } from '@/lib/bongging-reward';
import {
  ensureSignedIn,
  forgetSession,
  MissingServerConfigError,
  ServerSignInError,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from '@/lib/supabase';

// 봉그깅 인증 = 서버(Supabase Edge Functions)에 사진을 보내면 서버가 같은 사진인지 확인하고, Gemini로 판별하고,
// 기록을 남긴 뒤 결과(경험치·성장)를 돌려준다. Gemini 키는 서버에만 있다.
// API 명세: Gachi-Gochi-BE README "봉그깅" · POST /functions/v1/bongging/certifications
export const BONGGING_CERTIFICATION_PATH = '/functions/v1/bongging/certifications';

// 서버는 Gemini를 30초까지 기다린다. 사진 올리는 시간까지 더해 넉넉히.
const REQUEST_TIMEOUT_MS = 45000;

// 긴 변 기준으로 이보다 크면 줄여서 보낸다. 서버 업로드·Gemini 토큰이 줄고, 서버의 같은 사진 확인도 빨라진다.
const MAX_IMAGE_SIDE = 1280;
const JPEG_QUALITY = 0.7;

export type BonggingCertificationInput = {
  imageUri: string;
  latitude: number | null;
  longitude: number | null;
  locationSource: BonggingLocationSource;
  /** 사진을 찍은 시각(ISO). 모르면 비워 둔다 */
  capturedAt?: string | null;
};

/** 서버가 돌려준 오류 코드 (BE README 오류 표) */
export type BonggingErrorCode =
  | 'DUPLICATE_IMAGE'
  | 'DAILY_LIMIT_EXCEEDED'
  | 'AI_UNAVAILABLE'
  | 'INVALID_IMAGE'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'INTERNAL_ERROR'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'NOT_CONFIGURED'
  | 'SIGN_IN_FAILED'
  | 'UNKNOWN';

export class BonggingApiError extends Error {
  constructor(
    readonly code: BonggingErrorCode,
    readonly status?: number,
    message?: string,
  ) {
    super(message ?? code);
  }
}

type ServerSuccess = {
  certificationId: string;
  status: 'success' | 'failure';
  items: BonggingItem[];
  xp: number;
  growthStacks: number;
  message: string;
  remainingToday?: number;
};

export async function certifyBongging(input: BonggingCertificationInput): Promise<BonggingVerification> {
  const image = await shrinkForUpload(input.imageUri);
  try {
    return await send(input, image);
  } catch (error) {
    // 폰에 남은 로그인이 서버에서 지워졌으면(401) 새로 로그인해서 한 번만 다시 보낸다.
    if (error instanceof BonggingApiError && error.code === 'UNAUTHORIZED') {
      await forgetSession();
      return send(input, image);
    }
    throw error;
  }
}

async function send(input: BonggingCertificationInput, imageUri: string): Promise<BonggingVerification> {
  let accessToken: string;
  try {
    accessToken = (await ensureSignedIn()).access_token;
  } catch (error) {
    if (error instanceof MissingServerConfigError) {
      throw new BonggingApiError('NOT_CONFIGURED');
    }
    if (error instanceof ServerSignInError) {
      throw new BonggingApiError('SIGN_IN_FAILED', undefined, error.message);
    }
    throw new BonggingApiError('NETWORK', undefined, String(error));
  }

  const form = new FormData();
  await appendImage(form, imageUri);
  if (input.capturedAt) {
    form.append('capturedAt', input.capturedAt);
  }
  form.append('locationSource', input.locationSource);
  if (input.latitude != null && input.longitude != null) {
    form.append('latitude', String(input.latitude));
    form.append('longitude', String(input.longitude));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    // Content-Type 은 넣지 않는다. FormData 경계(boundary)를 fetch 가 직접 붙인다.
    response = await fetch(`${SUPABASE_URL}${BONGGING_CERTIFICATION_PATH}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${accessToken}` },
      body: form,
      signal: controller.signal,
    });
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    throw new BonggingApiError(aborted ? 'TIMEOUT' : 'NETWORK', undefined, String(error));
  } finally {
    clearTimeout(timer);
  }

  const body = (await response.json().catch(() => null)) as
    | (ServerSuccess & { error?: undefined })
    | { error?: { code?: string; message?: string } }
    | null;

  if (!response.ok || !body || body.error) {
    const code = (body?.error?.code ?? (response.status === 401 ? 'UNAUTHORIZED' : 'UNKNOWN')) as BonggingErrorCode;
    throw new BonggingApiError(code, response.status, body?.error?.message);
  }

  const result = body as ServerSuccess;
  if (__DEV__) {
    console.log('[bongging] server result', {
      certificationId: result.certificationId,
      status: result.status,
      xp: result.xp,
      remainingToday: result.remainingToday,
    });
  }
  return {
    status: result.status,
    items: result.items ?? [],
    xp: result.xp ?? 0,
    growthStacks: result.growthStacks ?? 0,
    message: result.message ?? '',
  };
}

export function bonggingErrorMessage(error: unknown): string {
  if (__DEV__) {
    console.warn('[bongging] certification failed', error);
  }
  const code = error instanceof BonggingApiError ? error.code : 'UNKNOWN';
  switch (code) {
    case 'DUPLICATE_IMAGE':
      return '이미 인증에 쓴 사진이에요. 새로 찍어 주세요.';
    case 'DAILY_LIMIT_EXCEEDED':
      return '오늘 할 수 있는 봉그깅을 다 했어요.';
    case 'AI_UNAVAILABLE':
      return '사진 확인이 잠시 어려워요. 조금 뒤에 다시 시도해 주세요.';
    case 'INVALID_IMAGE':
    case 'VALIDATION_ERROR':
      return '사진 형식이나 크기를 확인해 주세요.';
    case 'NETWORK':
      return '인터넷 연결을 확인하고 다시 시도해 주세요.';
    case 'TIMEOUT':
      return '확인이 오래 걸려요. 다시 시도해 주세요.';
    case 'NOT_CONFIGURED':
      return '서버 주소가 없어요. .env 를 확인해 주세요.';
    case 'SIGN_IN_FAILED':
    case 'UNAUTHORIZED':
      return '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
    default:
      return '사진을 확인하지 못했어요. 다시 시도해 주세요.';
  }
}

async function shrinkForUpload(uri: string): Promise<string> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const landscape = original.width >= original.height;
  const image =
    Math.max(original.width, original.height) > MAX_IMAGE_SIDE
      ? await ImageManipulator.manipulate(original)
          .resize(landscape ? { width: MAX_IMAGE_SIDE, height: null } : { width: null, height: MAX_IMAGE_SIDE })
          .renderAsync()
      : original;
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}

async function appendImage(form: FormData, uri: string) {
  if (Platform.OS === 'web') {
    // 웹은 파일 주소(blob:·data:)를 실제 파일 데이터로 바꿔서 넣어야 한다.
    const blob = await (await fetch(uri)).blob();
    form.append('image', new Blob([blob], { type: 'image/jpeg' }), 'bongging.jpg');
    return;
  }
  // 앱(iOS·안드로이드)은 Expo fetch 가 File(Blob 형태)만 읽는다. { uri, name, type } 객체를 넣으면
  // "Unsupported FormDataPart implementation" 으로 실패하고, 화면에는 '인터넷 연결 확인'으로 보인다.
  form.append('image', new File(uri) as unknown as Blob);
}

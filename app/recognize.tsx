import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetImageButton } from '@/components/gachi-ui/asset-image-button';
import { GalmuriText } from '@/components/gachi-ui/galmuri-text';
import { usePlayState } from '@/components/play-state';
import { gachiUi, galmuri } from '@/constants/gachi-ui';
import { uiBongging, uiButtons } from '@/constants/ui-assets';
import { useResponsive } from '@/hooks/use-responsive';
import { BonggingApiError, bonggingErrorMessage, certifyBongging } from '@/lib/bongging-api';
import {
  BONGGING_DAILY_LIMIT,
  isBonggingDailyLimitReached,
  markBonggingCertified,
  readBonggingDailyCount,
} from '@/lib/bongging-daily';
import { localFailureVerification, type BonggingVerification } from '@/lib/bongging-reward';
import { goIslandHome } from '@/lib/go-island-home';
import { playSound } from '@/lib/sound';

const pixelImageStyle = Platform.OS === 'web' ? ({ imageRendering: 'pixelated' } as const) : undefined;

// 사진 틀 그림(bong-photo-frame.png, 240×240)은 가운데 창이 비어 있지 않고 와이어프레임 예시 그림(바다·병·캔)으로 채워져 있다.
// 그래서 실제 사진을 틀 위 '창' 자리에 올리고, 오른쪽 아래 '찰칵!' 딱지만 틀 그림에서 오려 사진 위에 다시 얹는다.
// 좌표는 그림 픽셀 기준 (창 = 안쪽 검은 선 안, 딱지 = 그림자까지)
const FRAME_ART = 240;
const FRAME_WINDOW = { x: 12, y: 10, w: 214, h: 212 };
const FRAME_SNAP_TAG = { x: 140, y: 180, w: 86, h: 36 };
const CREAM_BG = gachiUi.cream;

type Recognition = { verification: BonggingVerification } | { error: unknown };
/** confirm: 인증 확인 → analysis → failure (보상·한도는 홈 위 팝업) */
type Phase = 'boot' | 'confirm' | 'analysis' | 'failure';

// 서버(Supabase)에 사진을 보내 판별·기록·보상 계산까지 한 번에 받는다. Gemini 는 서버가 부른다.
function startRecognition(pending: NonNullable<ReturnType<typeof usePlayState>['pendingCertification']>): Promise<Recognition> {
  return certifyBongging({
    imageUri: pending.imageUri,
    latitude: pending.latitude,
    longitude: pending.longitude,
    locationSource: pending.locationSource,
    capturedAt: pending.capturedAt,
  }).then(
    (verification) => ({ verification }),
    (error: unknown) => ({ error }),
  );
}

function toImageUri(uri: string) {
  if (
    uri.startsWith('file:') ||
    uri.startsWith('content:') ||
    uri.startsWith('ph:') ||
    uri.startsWith('assets-library:') ||
    uri.startsWith('blob:') ||
    uri.startsWith('data:') ||
    uri.startsWith('http')
  ) {
    return uri;
  }
  return `data:image/jpeg;base64,${uri}`;
}

/**
 * 촬영 후 흐름 (개선 와프)
 * 확인 → 로딩 → 보상/실패/한도 (결과는 섬 배경 위 팝업)
 */
export default function RecognizeScreen() {
  const { scale, width } = useResponsive();
  const insets = useSafeAreaInsets();
  const { pendingCertification, finishBonggingCertification, cancelBonggingCertification } = usePlayState();
  const pendingImageUri = pendingCertification?.imageUri ?? null;
  const [photoUri, setPhotoUri] = useState(pendingImageUri);
  if (pendingImageUri && pendingImageUri !== photoUri) {
    setPhotoUri(pendingImageUri);
  }
  const photo = photoUri ? { uri: toImageUri(photoUri) } : null;

  const [phase, setPhase] = useState<Phase>('boot');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [verification, setVerification] = useState<BonggingVerification | null>(null);
  const [dailyCount, setDailyCount] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const recognition = useRef<Promise<Recognition> | null>(null);
  const ranRef = useRef(false);

  const cancelAnalysis = useCallback(() => {
    cancelBonggingCertification();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    goIslandHome();
  }, [cancelBonggingCertification]);

  const retryCapture = useCallback(() => {
    cancelBonggingCertification();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/camera');
  }, [cancelBonggingCertification]);

  const runAnalysis = useCallback(async () => {
    if (!pendingCertification || verifying) {
      return;
    }
    setVerifying(true);
    setPhase('analysis');
    setAnalysisError(null);
    recognition.current ??= startRecognition(pendingCertification);
    try {
      const outcome = await recognition.current;
      if ('error' in outcome) {
        recognition.current = null;
        if (outcome.error instanceof BonggingApiError && outcome.error.code === 'DAILY_LIMIT_EXCEEDED') {
          // 서버 기준으로도 오늘 횟수를 다 썼다 → 한도 창 (와이어프레임 D15)
          cancelBonggingCertification();
          goIslandHome({ bongging: 'limit' });
          return;
        }
        setAnalysisError(bonggingErrorMessage(outcome.error));
        playSound('ui-error');
        setPhase('failure');
        return;
      }
      const next = outcome.verification;
      if (next.status === 'failure') {
        setVerification(next);
        playSound('ui-error');
        setPhase('failure');
        return;
      }
      try {
        // 서버에 이미 기록됐다. 폰에는 오늘 횟수와 경험치·성장만 더한다 (게임 상태는 폰 저장 · MVP)
        const count = await markBonggingCertified();
        finishBonggingCertification({
          xp: next.xp,
          growthStacks: next.growthStacks,
        });
        setVerification(next);
        // 보상 창은 홈 위에 띄운다 (와이어프레임 최신판 D13)
        goIslandHome({
          bongging: 'reward',
          xp: String(next.xp),
          count: String(count),
        });
      } catch {
        setAnalysisError('인증 결과를 저장하지 못했어요. 다시 시도해 주세요.');
        setPhase('failure');
      }
    } finally {
      setVerifying(false);
    }
  }, [cancelBonggingCertification, finishBonggingCertification, pendingCertification, verifying]);

  useEffect(() => {
    if (ranRef.current) {
      return;
    }
    ranRef.current = true;
    void (async () => {
      if (!pendingImageUri) {
        setPhase('failure');
        return;
      }
      const count = await readBonggingDailyCount();
      setDailyCount(count);
      if (await isBonggingDailyLimitReached()) {
        // 하루 한도 창도 홈 위에 띄운다 (와이어프레임 최신판 D15)
        cancelBonggingCertification();
        goIslandHome({ bongging: 'limit' });
        return;
      }
      setPhase('confirm');
    })();
  }, [cancelBonggingCertification, pendingImageUri]);

  const popupWidth = Math.min(width - scale(40), scale(300));
  const showConfirm = (phase === 'confirm' || phase === 'failure') && photo;

  return (
    <View style={{ flex: 1, backgroundColor: CREAM_BG }}>
      <StatusBar style="dark" />

      <View
        style={{
          flex: 1,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, scale(12)),
        }}>
        {phase === 'analysis' ? null : <BongHeader onBack={cancelAnalysis} />}

        {/* 와이어프레임 최신판 D11: 위 줄 바로 밑에 오늘 횟수 칩 */}
        {phase === 'confirm' || phase === 'failure' ? (
          <View style={{ alignItems: 'center' }}>
            <DailyChip count={dailyCount} />
          </View>
        ) : null}

        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: scale(20),
          }}>
          {showConfirm ? (
            <ConfirmPanel
              photo={photo}
              verifying={verifying}
              onVerify={() => {
                void runAnalysis();
              }}
              onRetake={retryCapture}
            />
          ) : null}

          {phase === 'analysis' ? <AnalysisLoading onCancel={cancelAnalysis} /> : null}
        </View>
      </View>

      {/* 와이어프레임 최신판 D14: 사진 확인 화면을 어둡게 하고 실패 창.
          창 밖을 누르면 창만 닫혀 같은 사진으로 '인증허게'를 다시 누를 수 있다 (네트워크 실패 때 다시 찍지 않아도 되게) */}
      {phase === 'failure' ? (
        <Pressable
          accessibilityViewIsModal
          accessibilityLabel="실패 창 닫기"
          onPress={() => {
            if (!photo) return;
            recognition.current = null;
            setPhase('confirm');
          }}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: 'rgba(24,16,10,0.45)',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {/* 창 안쪽을 눌러서는 닫히지 않게 터치를 여기서 받는다 */}
          <View onStartShouldSetResponder={() => true}>
            <BakedPopup
              source={uiBongging.popupFail}
              width={popupWidth}
              aspect={232 / 352}
              centerLabel="다시 찍기"
              onCenter={retryCapture}
              accessibilityHint={analysisError ?? verification?.message ?? localFailureVerification.message}
            />
            {analysisError ? (
              <View
                style={{
                  marginTop: scale(10),
                  alignSelf: 'center',
                  maxWidth: popupWidth,
                  paddingHorizontal: scale(14),
                  paddingVertical: scale(6),
                  borderRadius: scale(12),
                  backgroundColor: gachiUi.beige,
                  borderWidth: scale(2),
                  borderColor: gachiUi.ink,
                }}>
                <GalmuriText size={12} center>
                  {analysisError}
                </GalmuriText>
              </View>
            ) : null}
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

/** 위 줄(와이어프레임 최신판): ← 50 | 봉그깅 | 봉투 동그란 그림 */
function BongHeader({ onBack }: { onBack: () => void }) {
  const { scale } = useResponsive();
  return (
    <View style={{ height: scale(79) }}>
      <View style={{ position: 'absolute', left: scale(20), top: scale(47 - 25) }}>
        <AssetImageButton source={uiButtons.squareBack} label="뒤로" width={50} height={50} onPress={onBack} />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: scale(47 - 16),
          height: scale(32),
          justifyContent: 'center',
        }}>
        <GalmuriText size={22} bold center style={{ fontFamily: galmuri.bold }}>
          봉그깅
        </GalmuriText>
      </View>
      <Image
        source={uiButtons.roundBond}
        accessible={false}
        style={{
          position: 'absolute',
          right: scale(20),
          top: scale(47 - 25),
          width: scale(50),
          height: scale(50),
          ...pixelImageStyle,
        }}
        contentFit="contain"
      />
    </View>
  );
}

function DailyChip({ count }: { count: number }) {
  const { scale } = useResponsive();
  return (
    <View
      style={{
        paddingHorizontal: scale(14),
        paddingVertical: scale(5),
        borderRadius: scale(12),
        backgroundColor: gachiUi.beige,
        borderWidth: scale(2),
        borderColor: gachiUi.ink,
      }}>
      <GalmuriText size={11} center>
        {`오늘 봉그깅 ${Math.min(count, BONGGING_DAILY_LIMIT)}/${BONGGING_DAILY_LIMIT}`}
      </GalmuriText>
    </View>
  );
}

/** 와프 3: 오늘 횟수 · 확인 말풍선 · 사진 프레임 · 인증/다시찍기 */
function ConfirmPanel({
  photo,
  verifying,
  onVerify,
  onRetake,
}: {
  photo: { uri: string };
  verifying: boolean;
  onVerify: () => void;
  onRetake: () => void;
}) {
  const { scale, width } = useResponsive();
  const frame = Math.min(scale(240), width - scale(64));
  const k = frame / FRAME_ART;
  const bubbleW = Math.min(scale(220), width - scale(64));

  return (
    <View style={{ width: '100%', alignItems: 'center', gap: scale(14) }}>
      <Image
        source={uiBongging.bubbleConfirm}
        style={{
          width: bubbleW,
          height: bubbleW * (44 / 238),
          ...pixelImageStyle,
        }}
        contentFit="contain"
      />

      <View
        style={{
          width: frame,
          height: frame,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Image
          source={uiBongging.photoFrame}
          style={{
            position: 'absolute',
            width: frame,
            height: frame,
            ...pixelImageStyle,
          }}
          contentFit="contain"
        />
        <Image
          source={photo}
          style={{
            position: 'absolute',
            left: FRAME_WINDOW.x * k,
            top: FRAME_WINDOW.y * k,
            width: FRAME_WINDOW.w * k,
            height: FRAME_WINDOW.h * k,
          }}
          contentFit="cover"
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: FRAME_SNAP_TAG.x * k,
            top: FRAME_SNAP_TAG.y * k,
            width: FRAME_SNAP_TAG.w * k,
            height: FRAME_SNAP_TAG.h * k,
            overflow: 'hidden',
          }}>
          <Image
            source={uiBongging.photoFrame}
            accessible={false}
            style={{
              position: 'absolute',
              left: -FRAME_SNAP_TAG.x * k,
              top: -FRAME_SNAP_TAG.y * k,
              width: frame,
              height: frame,
              ...pixelImageStyle,
            }}
            contentFit="contain"
          />
        </View>
      </View>

      <View style={{ alignItems: 'center', gap: scale(10), marginTop: scale(8) }}>
        <AssetImageButton
          source={uiBongging.verify}
          label={verifying ? '인증 중…' : '인증하기'}
          width={170}
          height={40}
          disabled={verifying}
          onPress={onVerify}
        />
        <AssetImageButton
          source={uiBongging.retake}
          label="다시 찍기"
          width={148}
          height={40}
          disabled={verifying}
          onPress={onRetake}
        />
      </View>
    </View>
  );
}

/** 와이어프레임 최신판 D12: 큰 귤새 + '확인허는 중이우다..' + 점 로딩 */
function AnalysisLoading({ onCancel }: { onCancel: () => void }) {
  const { scale, width } = useResponsive();
  const artWidth = Math.min(scale(240), width - scale(48));
  const artHeight = artWidth * (184 / 240);
  // 그림 아래쪽 글자·점은 잘라 내고 귀여운 귤새만 쓴다
  const clipHeight = artHeight * 0.58;

  return (
    <View style={{ flex: 1, width: '100%', alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: scale(22), left: 0 }}>
        <AssetImageButton source={uiButtons.squareBack} label="뒤로" width={50} height={50} onPress={onCancel} />
      </View>

      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: scale(14),
        }}>
        <View
          style={{
            width: artWidth,
            height: clipHeight,
            overflow: 'hidden',
            alignItems: 'center',
          }}>
          <Image
            source={uiBongging.loading}
            style={{ width: artWidth, height: artHeight, ...pixelImageStyle }}
            contentFit="contain"
          />
        </View>
        <GalmuriText size={16} center>
          확인허는 중이우다..
        </GalmuriText>
        <LoadingDots />
      </View>
    </View>
  );
}

function LoadingDots() {
  const { scale } = useResponsive();
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((current) => (current + 1) % 7);
    }, 200);
    return () => clearInterval(timer);
  }, []);

  const size = scale(5);

  return (
    <View accessibilityLabel="확인 진행 중" style={{ flexDirection: 'row', alignItems: 'center', gap: scale(5) }}>
      {[0, 1, 2, 3, 4, 5, 6].map((index) => (
        <View
          key={index}
          style={{
            width: size,
            height: size,
            backgroundColor: gachiUi.green,
            opacity: index === active ? 1 : 0.4,
            transform: [{ translateY: index === active ? -scale(2) : 0 }],
          }}
        />
      ))}
    </View>
  );
}

function BakedPopup({
  source,
  width,
  aspect,
  leftLabel,
  rightLabel,
  centerLabel,
  onLeft,
  onRight,
  onCenter,
  accessibilityHint,
}: {
  source: number;
  width: number;
  aspect: number;
  leftLabel?: string;
  rightLabel?: string;
  centerLabel?: string;
  onLeft?: () => void;
  onRight?: () => void;
  onCenter?: () => void;
  accessibilityHint?: string;
}) {
  const height = width * aspect;
  const hitTop = height * 0.72;
  const hitHeight = height * 0.22;

  return (
    <View accessibilityHint={accessibilityHint} style={{ width, height }}>
      <Image source={source} style={{ width, height, ...pixelImageStyle }} contentFit="contain" />
      {onLeft && onRight ? (
        <View
          style={{
            position: 'absolute',
            left: width * 0.08,
            right: width * 0.08,
            top: hitTop,
            height: hitHeight,
            flexDirection: 'row',
            gap: width * 0.04,
          }}>
          <Pressable accessibilityRole="button" accessibilityLabel={leftLabel} onPress={onLeft} style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityLabel={rightLabel} onPress={onRight} style={{ flex: 1 }} />
        </View>
      ) : null}
      {onCenter ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={centerLabel}
          onPress={onCenter}
          style={{
            position: 'absolute',
            left: width * 0.18,
            right: width * 0.18,
            top: hitTop,
            height: hitHeight,
          }}
        />
      ) : null}
    </View>
  );
}

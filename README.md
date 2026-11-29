# 가치고치 (Gachi Gochi)

걸음과 쓰레기 줍기(봉그깅)로 **귤새(고치)**를 키우는 제주·픽셀 감성 모바일 앱입니다.  
섬에서 고치를 돌보고, 걷기로 귤·경험치를 모으며, 봉그깅으로 인증하고, XP가 쌓이면 섬이 넓어집니다. 상점·도감·모험으로 성장의 흔적을 확인합니다.

Expo SDK 58 · Expo Router · Phaser 섬 · 픽셀 UI

---

## 앱 한눈에 보기

### 1. 섬 홈

고치가 사는 Phaser 섬입니다. 왼쪽 위에 레벨·XP 바와 귤 잔액이, 오른쪽 위에 메뉴·상점·도감·도움말이 있습니다. 오른쪽 아래 나침반으로 **가치 실천**(걷기·봉그깅)을 엽니다.

![섬 홈](docs/screenshots/01-island-home.png)

### 2. 가치 실천

나침반을 누르면 걷기와 봉그깅 중 하나를 고릅니다. 걷기는 걸음 수로 자동 인증되고, 봉그깅은 카메라로 쓰레기를 찍어 인증합니다.

![가치 실천](docs/screenshots/08-value-practice.png)

### 3. 홈 도움말

`?`를 누르면 섬에서 할 일을 바로 다시 볼 수 있습니다. 메뉴에서는 온보딩·활동 튜토리얼도 다시 볼 수 있습니다.

![홈 도움말](docs/screenshots/07-home-help.png)

### 4. 걷기

오늘 걸음으로 단계별 귤·XP를 받습니다. 2,000보마다 보상(귤 10 + XP 5), 하루 목표 10,000보입니다.  
아이폰은 HealthKit, 안드로이드는 Health Connect로 오늘 누적 걸음을 읽습니다. (웹·미지원 기기에서는 안내 문구가 뜹니다.)

![걷기](docs/screenshots/02-walking.png)

### 5. 봉그깅

카메라(또는 갤러리)로 쓰레기를 찍어 인증하는 화면입니다. Gemini로 쓰레기 여부를 판별하고, 성공하면 경험치가 쌓여 고치가 자랍니다. 하루 3회까지입니다.

![봉그깅](docs/screenshots/03-bongging.png)

### 6. 도감

발견한 귤새·생물을 모아 보는 화면입니다. 검색·정렬로 찾고, 아직 못 본 친구는 실루엣으로 남습니다.

![도감](docs/screenshots/04-collection.png)

### 7. 상점

귤로 캐릭터·섬을 꾸밉니다. 미리보기에서 착용을 확인하고, 섬 꾸미기 탭으로 장식을 고릅니다. (귤코인 구매 탭은 아직 준비 중입니다.)

![상점](docs/screenshots/05-shop.png)

### 8. 모험 보내기

서쪽 숲을 열면 고치를 모험에 보낼 수 있습니다. 코스(오름·동백 숲길·귤꽃 과수원)를 고르면 시간이 지나 알 등 보상을 받습니다. 하루 3회입니다.

![모험](docs/screenshots/06-explore.png)

---

## 주요 흐름

1. **웰컴 → 들어가기**로 섬에 들어갑니다. (백엔드 연동 전이라 로그인 없이 바로 입장합니다.)
2. **온보딩**으로 알을 만나고 이름을 짓습니다.
3. **활동 튜토리얼**로 나침반 → 가치 실천(봉그깅·걷기)을 한 바퀴 돕니다.
4. 평소에는 섬에서 고치를 키우고, 걷기·봉그깅으로 귤·XP를 모읍니다.
5. XP가 쌓이면 화산이 분화하고 **섬이 넓어집니다**(동쪽 → 서쪽 숲 → 북쪽 → 남쪽). 서쪽 숲이 열리면 모험을 보낼 수 있습니다.
6. 메뉴에서 온보딩·활동 안내를 다시 볼 수 있고, 화면의 `?`로 기능 도움말을 엽니다.

성장·보상 데이터는 현재 **기기 로컬(AsyncStorage)** 에 저장됩니다.

---

## 기술 요약

| 영역 | 사용 |
|------|------|
| 앱 | Expo ~58, React Native, Expo Router |
| 섬 | Phaser 3 (`game/` → `npm run game:build`) + WebView |
| 걷기 | HealthKit / Health Connect |
| 봉그깅 | expo-camera, Gemini (`@google/genai`) |
| 상태 | AsyncStorage, 로컬 PlayState |

---

## 요구 사항

- Node.js 22.23.3 (`.nvmrc`). 이 맥에는 `n`이 있으므로 `sudo n 22.23.3`으로 맞춥니다.
- npm만 사용합니다. `package-lock.json`을 커밋하고 yarn/pnpm lock은 만들지 않습니다.
- HealthKit / Health Connect·카메라는 **Expo Go가 아니라 development build**가 필요합니다.

Git 줄바꿈은 레포의 `.gitattributes`가 LF로 맞춥니다. 각자 컴퓨터에서 한 번만 아래를 실행합니다.

```bash
git config --global core.autocrlf false
```

## 실행

```bash
npm install
npm start
```

QR이 다른 IP로 잡히면 `npx expo start --tunnel`로 엽니다. 윈도우에서 흔합니다.

네이티브 기능(건강·카메라) 확인:

```bash
npx expo run:ios
# 또는
npx expo run:android
```

섬 게임(Phaser)을 고친 뒤에는 빌드해 앱에 넣습니다.

```bash
npm run game:build
```

라이브러리는 `npx expo install <패키지>`로 추가합니다. 합치기 전에는 `npm run doctor`를 실행합니다.

## 환경 변수

`.env.example`을 `.env`로 복사해 값을 채웁니다. 앱에 들어갈 값은 `EXPO_PUBLIC_`로 시작합니다. `.env`는 커밋하지 않습니다.

- `EXPO_PUBLIC_API_URL` — API 베이스 (서버 연동 시)
- `EXPO_PUBLIC_GEMINI_API_KEY` — 봉그깅 쓰레기 판별용 (테스트용; 클라에 노출됩니다)

## 아직 준비 중인 것

- 백엔드 로그인·회원가입 (`AUTH_ENABLED=false`, UI만)
- 서버 동기화(걷기·보상·도감 등) — 지금은 로컬만
- 귤코인 IAP, 로컬 상점 방문, 퀘스트 진행 UI
- 하단 탭바(숨김) · 일부 옛 목업 라우트(`walk`/`stroll` 등)

## 배포

스토어에 올리는 파일은 EAS Build가 클라우드에서 만듭니다. 맥이 없어도 iOS 빌드가 됩니다. `ios`/`android` 폴더는 커밋하지 않습니다.

`app.json`의 번들 ID는 `com.gachigochi.app`입니다. 스토어에 올린 뒤에는 바꾸지 않습니다.

`eas.json` 프로필:

- `development`: development build (`expo-dev-client`)
- `preview`: 스토어 심사 없이 폰에 설치. Android는 APK
- `production`: App Store / Play 스토어 제출용

### 계정

- [Expo](https://expo.dev) 계정
- Apple Developer Program (연 $99) — iOS 실기기·스토어
- Google Play Console (등록비 $25) — Play 스토어

### 폰에 깔아서 확인

```bash
npx eas-cli login
npx eas-cli init
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile preview
```

### App Store / Play 스토어

```bash
npx eas-cli build --platform all --profile production
npx eas-cli submit --platform ios --profile production
npx eas-cli submit --platform android --profile production
```

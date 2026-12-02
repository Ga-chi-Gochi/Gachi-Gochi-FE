# 가치고치 (Gachi Gochi)

걸음과 쓰레기 줍기(봉그깅)로 **귤새(고치)**를 키우는 제주·픽셀 감성 모바일 앱입니다.  
섬에서 고치를 돌보고, 걷기로 귤·경험치를 모으며, 봉그깅으로 인증하고, XP가 쌓이면 섬이 넓어집니다.

---

## 팀원

| 이름 | 직무 | GitHub 계정 | 담당 기능 |
|------|------|-------------|-----------|
| 윤효린 | 기획/디자인 및 팀장 |  -  | UI디자인, 캐릭터 디자인 |
| 박연보 | 기획/디자인 |  -  | UI디자인, 캐릭터 디자인 |
| 정현우 | 프론트엔드 | [@xlouisjungx](https://github.com/xlouisjungx) | 섬 구현 및 확장, 봉그깅, 탐험, 튜토리얼 |
| 홍지수 | 프론트엔드 | [@20elli20-beep](https://github.com/20elli20-beep) | 섬 구현 및 확장, 상점, 도감 |
| 이승현 | 백엔드 | [@seunghyeon-L](https://github.com/seunghyeon-L) | 게임 애니메이션·최적화, 사운드 제작, 봉그깅 인증 로직·서버 연결 |

---

## 시작하기

### 요구 사항

- Node.js 22.23.3 (`.nvmrc`). 맥에서 `n`을 쓰면 `sudo n 22.23.3`
- **npm만** 사용 (`package-lock.json` 커밋, yarn/pnpm lock 금지)
- HealthKit / Health Connect·카메라는 **Expo Go가 아니라 development build** 필요

Git 줄바꿈은 레포 `.gitattributes`가 LF로 맞춥니다. 각자 한 번만:

```bash
git config --global core.autocrlf false
```

### 환경 변수

`.env.example`을 `.env`로 복사해 값을 채웁니다. 앱에 들어갈 값은 `EXPO_PUBLIC_`로 시작합니다. `.env`는 커밋하지 않습니다.

- `EXPO_PUBLIC_SUPABASE_URL` · `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — 백엔드(Supabase). 봉그깅 사진을 서버로 보내면 서버가 Gemini로 판별한다 (Gemini 키는 서버에만). 키는 백엔드 담당에게 받는다
- `EXPO_PUBLIC_API_URL` — 걷기·탐험 API (정식 출시 때. MVP에서는 비움)
- EAS 빌드(APK)·Vercel(웹)은 `.env` 를 올리지 않으므로 같은 두 값을 각각 EAS 환경 변수·Vercel 환경 변수에 넣는다

### 실행

```bash
npm install
npm start
```

QR IP가 잘못 잡히면 `npx expo start --tunnel` (윈도우에서 흔함).

네이티브 기능(건강·카메라):

```bash
npx expo run:ios
# 또는
npx expo run:android
```

Phaser 섬을 수정한 뒤:

```bash
npm run game:build
```

라이브러리 추가: `npx expo install <패키지>` · 합치기 전: `npm run doctor`

---

## 기술 스택 · 아키텍처

Expo SDK 58 · Expo Router · Phaser 섬 · 픽셀 UI

| 블록 | 구성 | 연결 |
|------|------|------|
| **Expo App** | Expo · React Native · TypeScript · Expo Router | 기기 앱 ↔ 화면·상태 |
| | `IslandGame` (Phaser · WebView) ↔ `PlayStateProvider` (`postMessage`) | 섬 게임 · 전역 플레이 상태 |
| | `AsyncStorage` (기기 로컬 · **SoT**) | 온보딩·섬·걷기·보상 저장 |
| **External** | HealthKit / Health Connect (걷기 데이터) | Expo App ↔ `건강 데이터` |
| | Gemini (Vision API · **서버 전용**) | Backend → `AI 판별` (앱 직접 호출 없음) |
| **Backend** | Supabase Edge Functions (Deno · TypeScript, **서울**) | Expo App → `REST · 봉그깅` |
| **Build & Deploy** | EAS Build → iOS · Android | `앱 배포` → Expo App |
| | Server Deploy = Supabase (서울) | Edge Functions 운영 |

<img src="docs/architecture-overview-ai-v2.jpg" width="820" alt="가치고치 시스템 아키텍처" />

설계 근거·데이터·로드맵: **[docs/architecture.md](docs/architecture.md)**

---

## 앱 기능

성장·보상 데이터는 현재 **기기 로컬(AsyncStorage)** 에 저장됩니다.  
흐름: 웰컴 → 온보딩 → 가치 실천(걷기·봉그깅) → 섬 확장 · 모험 · 도감 · 상점 · 진화

> 스크린샷은 실제 기기(iOS) 화면 녹화에서 캡처했습니다. (`docs/screenshots/app/`)

### 1. 시작 · 온보딩

웰컴에서 `들어가게`로 시작합니다. 섬에 도착한 알에게 인사하고 이름을 지어 줍니다.  
(지금은 `AUTH_ENABLED=false`라 로그인 없이 바로 섬으로 들어갑니다.)

<p>
<img src="docs/screenshots/app/01-welcome.png" width="200" alt="웰컴" />
<img src="docs/screenshots/app/02-island-arrive.png" width="200" alt="섬 도착" />
<img src="docs/screenshots/app/03-egg-intro.png" width="200" alt="알 인사" />
<img src="docs/screenshots/app/04-egg-name.png" width="200" alt="알 이름 짓기" />
</p>

### 2. 튜토리얼

처음 한 번, 메뉴 · 나침반 · 가치 실천을 하나씩 짚어 줍니다.

<p>
<img src="docs/screenshots/app/05-tutorial-menu.png" width="200" alt="메뉴 안내" />
<img src="docs/screenshots/app/06-tutorial-compass.png" width="200" alt="나침반 안내" />
</p>

### 3. 섬 홈

고치가 사는 Phaser 섬이 메인입니다. 핀치 줌·패닝으로 섬을 둘러보고 고치를 탭할 수 있습니다.

| 위치 | 기능 |
|------|------|
| 왼쪽 위 | 레벨 · XP 바 · 귤 잔액 |
| 오른쪽 위 | 메뉴 · 상점 · 도감 · 도움말(`?`) |
| 오른쪽 아래 | 나침반 → **가치 실천**(걷기 / 봉그깅) |
| 섬 | 핀치 줌·패닝, 고치 탭, XP로 구역 확장 |

<p>
<img src="docs/screenshots/app/41-home.png" width="200" alt="섬 홈" />
<img src="docs/screenshots/app/42-home-zoom.png" width="200" alt="섬 확대" />
</p>

### 4. 걷기

목표 **10,000보**, 2,000보마다 보상(귤 10 + XP 5).  
iOS HealthKit · Android Health Connect (웹·미지원 기기는 안내).

<p>
<img src="docs/screenshots/app/07-health-permission.png" width="200" alt="건강 데이터 권한" />
<img src="docs/screenshots/app/08-walk-guide.png" width="200" alt="걷기 안내" />
<img src="docs/screenshots/app/09-walk-main.png" width="200" alt="걷기 화면" />
<img src="docs/screenshots/app/10-walk-reward.png" width="200" alt="걷기 보상" />
</p>

### 5. 봉그깅

카메라(또는 갤러리)로 쓰레기 인증 · Gemini 판별 · 하루 **3회**.

<p>
<img src="docs/screenshots/app/16-bong-camera-permission.png" width="200" alt="카메라 권한" />
<img src="docs/screenshots/app/17-bong-camera.png" width="200" alt="봉그깅 카메라" />
<img src="docs/screenshots/app/18-bong-verify.png" width="200" alt="봉그깅 확인" />
<img src="docs/screenshots/app/19-bong-loading.png" width="200" alt="봉그깅 판별 중" />
</p>

<p>
<img src="docs/screenshots/app/21-bong-xp.png" width="200" alt="봉그깅 XP 보상" />
</p>

### 6. 성장 · 진화 · 섬 확장

걷기·봉그깅으로 쌓인 XP로 `Lv.1 알 → Lv.2 새싹 → … → Lv.4 가치고치`로 자랍니다.  
XP가 차면 화산재 연출 후 섬이 넓어집니다 (동쪽 → 서쪽 숲 → 북쪽 → 남쪽). `Lv.4` 이후엔 섬을 마음껏 꾸밀 수 있습니다.

<p>
<img src="docs/screenshots/app/12-hatch-egg.png" width="200" alt="알 성장" />
<img src="docs/screenshots/app/13-hatch-crack.png" width="200" alt="알이 깨지는 중" />
<img src="docs/screenshots/app/14-hatch-sprout.png" width="200" alt="새싹 진화" />
<img src="docs/screenshots/app/15-gochi-awake.png" width="200" alt="고치 깨어남" />
</p>

<p>
<img src="docs/screenshots/app/20-bong-levelup.png" width="200" alt="Lv.2 새싹 → Lv.4 가치고치 진화" />
<img src="docs/screenshots/app/11-walk-expand-ready.png" width="200" alt="섬 확장 준비" />
<img src="docs/screenshots/app/22-expand-transition.png" width="200" alt="섬 확장 연출" />
<img src="docs/screenshots/app/23-island-expanded.png" width="200" alt="확장된 섬" />
</p>

### 7. 모험 보내기

서쪽 숲 해금 후 모험 가능 · 하루 **3회**. 고치를 보내면 섬 숲 위에 남은 시간이 표시되고, 돌아오면 보상을 받습니다.

<p>
<img src="docs/screenshots/app/24-explore-open.png" width="200" alt="탐험 열림" />
<img src="docs/screenshots/app/25-explore-forest-guide.png" width="200" alt="숲 안내" />
<img src="docs/screenshots/app/26-explore-course.png" width="200" alt="모험 코스 선택" />
<img src="docs/screenshots/app/27-explore-select-gochi.png" width="200" alt="보낼 고치 선택" />
</p>

| 코스 | 시간 | 보상 예시 |
|------|------|-----------|
| 작은 오름 | 2시간 | 알 / 억새 |
| 동백 숲길 | 4시간 | 알 / 동백꽃 |
| 귤꽃 과수원 | 8시간 | 알 / 귤꽃 |

<p>
<img src="docs/screenshots/app/28-explore-tutorial.png" width="200" alt="모험 안내" />
<img src="docs/screenshots/app/29-explore-return.png" width="200" alt="모험 귀환" />
<img src="docs/screenshots/app/30-explore-reward.png" width="200" alt="모험 보상" />
<img src="docs/screenshots/app/31-island-after-explore.png" width="200" alt="모험 후 섬" />
</p>

### 8. 도감

발견한 귤새·생물을 수집 · 미발견은 실루엣.

<p>
<img src="docs/screenshots/app/39-collection.png" width="200" alt="도감 목록" />
<img src="docs/screenshots/app/40-collection-detail.png" width="200" alt="도감 상세" />
</p>

### 9. 상점 · 꾸미기

귤로 캐릭터(모자·선글라스·리본)와 섬(식물·조각상) 꾸미기 · 귤코인 IAP 탭은 준비 중.

<p>
<img src="docs/screenshots/app/32-shop.png" width="200" alt="상점" />
<img src="docs/screenshots/app/33-shop-equip-confirm.png" width="200" alt="착용 안내" />
<img src="docs/screenshots/app/34-shop-buy.png" width="200" alt="구매 확인" />
<img src="docs/screenshots/app/35-shop-dressed.png" width="200" alt="착용된 모습" />
</p>

<p>
<img src="docs/screenshots/app/36-decor-map.png" width="200" alt="섬 꾸미기 위치 선택" />
<img src="docs/screenshots/app/37-decor-items.png" width="200" alt="섬 꾸미기 아이템" />
<img src="docs/screenshots/app/38-decor-place.png" width="200" alt="섬 꾸미기 배치" />
</p>

---

## 아직 준비 중인 것

- 백엔드 로그인·회원가입 (`AUTH_ENABLED=false`, UI만)
- 서버 동기화(걷기·보상·도감 등) — 지금은 로컬만
- 귤코인 IAP, 로컬 상점 방문, 퀘스트 진행 UI
- 하단 탭바(숨김) · 일부 옛 목업 라우트(`walk`/`stroll` 등)

---

## 배포

### 웹 (Vercel)

배포 URL: [https://gachi-gochi-fe.vercel.app/](https://gachi-gochi-fe.vercel.app/)

<img src="docs/qr-web.png" width="180" alt="가치고치 웹 QR" />

### 앱 스토어 (EAS)

스토어 바이너리는 EAS Build가 클라우드에서 만듭니다. `ios`/`android` 폴더는 커밋하지 않습니다.  
번들 ID: `com.gachigochi.app` (스토어 등록 후 변경 금지).

`eas.json` 프로필:

- `development` — development build (`expo-dev-client`)
- `preview` — 심사 없이 폰 설치 (Android APK)
- `production` — App Store / Play 제출용

계정: [Expo](https://expo.dev) · Apple Developer (연 $99) · Google Play Console ($25)

```bash
npx eas-cli login
npx eas-cli init
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile preview
```

스토어 제출:

```bash
npx eas-cli build --platform all --profile production
npx eas-cli submit --platform ios --profile production
npx eas-cli submit --platform android --profile production
```

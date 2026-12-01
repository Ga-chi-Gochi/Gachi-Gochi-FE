# 가치고치 (Gachi Gochi)

걸음과 쓰레기 줍기(봉그깅)로 **귤새(고치)**를 키우는 제주·픽셀 감성 모바일 앱입니다.  
섬에서 고치를 돌보고, 걷기로 귤·경험치를 모으며, 봉그깅으로 인증하고, XP가 쌓이면 섬이 넓어집니다.

---

## 팀원

| 이름 | 직무 | GitHub 계정 | 담당 기능 |
|------|------|-------------|-----------|
| 윤효린 | 기획/디자인 및 팀장 | [@YoonHyorin](https://github.com/YoonHyorin) | UI디자인, 캐릭터 디자인 |
| 박연보 | 기획/디자인 | [@YeonboPark](https://github.com/YeonboPark) | UI디자인, 캐릭터 디자인 |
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

- `EXPO_PUBLIC_API_URL` — API 베이스 (서버 연동 시)
- `EXPO_PUBLIC_GEMINI_API_KEY` — 봉그깅 판별 테스트용 (클라 노출됨 · 운영은 서버 키 사용)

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

### 1. 시작 — 웰컴 · 로그인

`들어가게` → 로그인, `회원가입허게` → 회원가입.  
지금은 `AUTH_ENABLED=false`라 필드가 잠겨 있고, 로그인에서 바로 섬으로 들어갑니다.

<p>
<img src="docs/screenshots/00-welcome.png" width="220" alt="웰컴" />
<img src="docs/screenshots/01-login.png" width="220" alt="로그인" />
</p>

### 2. 온보딩 — 알 인사 · 부화

알을 두드려 인사하고, 걷기·봉그깅으로 쌓인 마음이 모여 귤새가 깨어납니다. `Lv.1 알 → Lv.2 새싹`

<p>
<img src="docs/screenshots/02-onboarding-egg.png" width="220" alt="알 온보딩" />
<img src="docs/screenshots/03-onboarding-hatch.png" width="220" alt="알 부화" />
</p>

### 3. 섬 홈 · 화산재 · 가치 실천

고치가 사는 Phaser 섬이 메인입니다. XP가 쌓이면 화산 분화 → 화산재 → 구역 개방.

<p>
<img src="docs/screenshots/10-home.png" width="200" alt="섬 홈" />
<img src="docs/screenshots/11-ash.png" width="200" alt="화산재" />
<img src="docs/screenshots/12-home-clear.png" width="200" alt="화산재 걷힘" />
</p>

| 위치 | 기능 |
|------|------|
| 왼쪽 위 | 레벨 · XP 바 · 귤 잔액 |
| 오른쪽 위 | 메뉴 · 상점 · 도감 · 도움말(`?`) |
| 오른쪽 아래 | 나침반 → **가치 실천**(걷기 / 봉그깅) |
| 섬 | 핀치 줌·패닝, 고치 탭, XP로 구역 확장 |

<img src="docs/screenshots/13-practice.png" width="240" alt="가치 실천 튜토리얼" />

### 4. 걷기

목표 **10,000보**, 2,000보마다 보상(귤 10 + XP 5).  
iOS HealthKit · Android Health Connect (웹·미지원 기기는 안내).

<p>
<img src="docs/screenshots/20-walking.png" width="240" alt="걷기 안내" />
<img src="docs/screenshots/21-walking-main.png" width="240" alt="걷기 화면" />
</p>

### 5. 봉그깅

카메라(또는 갤러리)로 쓰레기 인증 · Gemini 판별 · 하루 **3회**.

<p>
<img src="docs/screenshots/30-bongging.png" width="220" alt="봉그깅 카메라" />
<img src="docs/screenshots/31-bongging-help.png" width="220" alt="봉그깅 도움말" />
</p>

### 6. 성장 · 섬 확장

XP → 레벨업 → 화산재 연출 후 섬 확장 (동쪽 → 서쪽 숲 → 북쪽 → 남쪽).

<p>
<img src="docs/screenshots/40-levelup-lv3.png" width="220" alt="레벨업" />
<img src="docs/screenshots/53-home-expanded.png" width="220" alt="확장된 섬" />
</p>

### 7. 모험 보내기

서쪽 숲 해금 후 모험 가능 · 하루 **3회**.

<img src="docs/screenshots/50-explore.png" width="240" alt="모험 코스 선택" />

| 코스 | 시간 | 보상 예시 |
|------|------|-----------|
| 작은 오름 | 2시간 | 알 / 억새 |
| 동백 숲길 | 4시간 | 알 / 동백꽃 |
| 귤꽃 과수원 | 8시간 | 알 / 귤꽃 |

<p>
<img src="docs/screenshots/51-explore-return.png" width="220" alt="모험 귀환" />
<img src="docs/screenshots/52-explore-reward.png" width="220" alt="모험 보상" />
</p>

### 8. 도감

발견한 귤새·생물을 수집 · 미발견은 실루엣.

<p>
<img src="docs/screenshots/60-collection.png" width="200" alt="도감 목록" />
<img src="docs/screenshots/61-collection-detail.png" width="200" alt="도감 상세" />
<img src="docs/screenshots/62-collection-full.png" width="200" alt="도감 완성" />
</p>

### 9. 진화 — 가치고치

`Lv.4 가치고치` 이후 섬을 마음껏 꾸밀 수 있습니다.

<img src="docs/screenshots/70-evolution.png" width="240" alt="가치고치 진화" />

### 10. 상점 · 꾸미기

귤로 캐릭터·섬 꾸미기 · 귤코인 IAP 탭은 준비 중.

<p>
<img src="docs/screenshots/80-shop.png" width="200" alt="상점" />
<img src="docs/screenshots/81-shop-buy.png" width="200" alt="구매 확인" />
<img src="docs/screenshots/82-shop-equip.png" width="200" alt="착용 안내" />
</p>

<p>
<img src="docs/screenshots/83-shop-dressed.png" width="220" alt="착용된 상점 미리보기" />
<img src="docs/screenshots/90-home-dressed.png" width="220" alt="꾸민 섬 홈" />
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

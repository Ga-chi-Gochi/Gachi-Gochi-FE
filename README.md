# 가치고치 (Gachi Gochi)

걸음과 쓰레기 줍기(봉그깅)로 **귤새(고치)**를 키우는 제주·픽셀 감성 모바일 앱입니다.  
섬에서 고치를 돌보고, 걷기로 귤·경험치를 모으며, 봉그깅으로 인증하고, XP가 쌓이면 섬이 넓어집니다.

Expo SDK 58 · Expo Router · Phaser 섬 · 픽셀 UI

---

## 바로 체험

배포 URL: [https://gachi-gochi-fe.vercel.app/](https://gachi-gochi-fe.vercel.app/)

<p>
<img src="docs/qr-web.png" width="220" alt="가치고치 웹 QR" />
</p>

팀 출력용: [docs/qr-print.html](docs/qr-print.html) · 고해상도: [docs/qr-web-print.png](docs/qr-web-print.png)

스크린샷은 **실기기(iPhone)** 풀 스크린이며, README에서는 폭을 줄여 보여 줍니다.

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

| 영역 | 선택 | 이유 |
|------|------|------|
| 앱 | Expo / RN / Expo Router / TypeScript | 이미 구현 · EAS 배포 |
| 섬 | Phaser 3 + WebView | 픽셀·연출 자유도 |
| 걷기 | HealthKit / Health Connect | 네이티브 걸음 데이터 |
| 봉그깅 | expo-camera → Edge Functions → Gemini | 키는 서버 전용 |
| 상태 | AsyncStorage · 로컬 PlayState | 오프라인 · 연동 전 SoT |
| API / BaaS | Supabase Edge Functions (Deno · TS, **서울**) | Auth·DB·Storage 일체 |
| 배포(앱) | EAS | iOS/Android 클라우드 빌드 |

레이어·경로 표: **[docs/architecture.md](docs/architecture.md)** · 편집용 HTML: [docs/architecture-diagram.html](docs/architecture-diagram.html)

### 한 장으로 보기

![가치고치 시스템 아키텍처](docs/architecture-overview-ai-v2.jpg)

| 표기 | 의미 |
|------|------|
| 실선 박스 · 실선 화살표 | 지금 앱에서 동작하는 부분 |
| 점선 박스 (External) | 기기/외부 SaaS (HealthKit, Gemini) |

1. **Expo App** — 화면·상태·게임 (`Phaser` ↔ `PlayState`는 `postMessage`, 저장은 `AsyncStorage`)
2. **Backend** — 앱이 REST로 Edge Functions에 보내고, **서버가 Gemini를 호출**해 봉그깅을 판별
3. **Build** — `EAS` → iOS · Android · Server Deploy = **Supabase (서울)**

```mermaid
flowchart LR
  U[유저 모바일] --> App[Expo App]
  App --> Phaser[Phaser WebView]
  App --> AS[AsyncStorage]
  App --> HK[HealthKit / Health Connect]
  App --> Cam[Camera]
  App -->|REST| SB[Supabase Edge Functions]
  SB --> DB[(Auth / Postgres / Storage)]
  SB -->|AI 판별| Gem[Gemini]
```

### 왜 Edge Functions인가

| 후보 | 왜 지금 아닌가 |
|------|----------------|
| 마이크로서비스 | 팀·일정 대비 운영 비용이 큼 |
| 별도 FastAPI 게이트웨이 | 이미 Edge Functions로 API 운영 중 · 이중 스택 불필요 |
| 풀 클라만 | 계정·부정 사용·Gemini 키 노출·멀티 디바이스에 취약 |

가정: 소규모 팀 MVP · **로컬 우선 + Supabase(서울) Edge Functions** · 인프라 비용 최소화.

### 데이터 · 모듈 (초안)

서버 연동 시 Postgres 핵심 엔티티:

```mermaid
erDiagram
  profiles ||--o| play_states : has
  profiles ||--o{ walking_days : logs
  profiles ||--o{ bongging_certs : logs
  profiles ||--o{ explore_trips : sends
  profiles ||--o{ inventory_items : owns
  play_states {
    uuid user_id PK
    int growth_level
    int coins
    int xp
    jsonb unlocked_zones
  }
  walking_days {
    date day
    int steps
    jsonb claimed_tiers
  }
```

- 연동 전 SoT = **AsyncStorage** · 연동 후 = **서버 권위**, 로컬은 캐시
- 보상은 멱등 키(유저+날짜+티어)로 처리 · FE 스텁: `lib/walking-api.ts`, `lib/explore-api.ts`

| 모듈 | 책임 |
|------|------|
| Auth | 가입·로그인·JWT (`AUTH_ENABLED`) |
| Walking | 걸음 동기화·티어 보상 |
| Bongging | 인증·XP (판별은 Edge Functions → Gemini) |
| Explore | 파견·만료·보상 |
| Island / Play | 성장·구역·착용 동기화 |
| Collection / Shop | 도감·구매 검증 |

### 비기능 · 리스크

| 항목 | 전략 |
|------|------|
| 성능 | 섬은 로컬 렌더 · API는 보상·동기화만 |
| 보안 | 보상·구매 서버 검증 · Gemini 키 서버 전용 · HTTPS·JWT |
| 장애 | API 실패 시 로컬 유지 · “나중에 동기화” |

| 리스크 | 완화 |
|--------|------|
| Gemini 키 클라 노출 | 서버 경유 유지·강화 |
| 로컬↔서버 충돌 | 서버 last-write · 보상 멱등 |
| WebView·라우팅 (`/` 충돌) | `ISLAND_HOME=/(tabs)/island` 유지 |

### 로드맵

1. **지금** — 로컬 루프 · EAS · 온보딩·섬·걷기·봉그깅·모험·상점
2. **Auth** — Supabase Auth + `AUTH_ENABLED`
3. **동기화** — walking / explore / play-state 멱등 보상
4. **강화** — 봉그깅 일일 한도 서버화 · Sentry
5. **확장** — 푸시·퀘스트·IAP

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

### 웹

상단 [바로 체험](#바로-체험)과 동일 (Vercel).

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

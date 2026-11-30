# 가치고치 (Gachi Gochi)

걸음과 쓰레기 줍기(봉그깅)로 **귤새(고치)**를 키우는 제주·픽셀 감성 모바일 앱입니다.  
섬에서 고치를 돌보고, 걷기로 귤·경험치를 모으며, 봉그깅으로 인증하고, XP가 쌓이면 섬이 넓어집니다.

Expo SDK 58 · Expo Router · Phaser 섬 · 픽셀 UI

스크린샷은 **실기기(iPhone)** 풀 스크린입니다. README에서는 폭을 줄여 보여 줍니다.

### 웹으로 바로 열어보기

배포 URL: [https://gachi-gochi-fe.vercel.app/](https://gachi-gochi-fe.vercel.app/)

폰 카메라로 스캔하면 같은 주소로 이동합니다.

<p>
<img src="docs/qr-web.png" width="220" alt="가치고치 웹 QR" />
</p>

팀 출력용(인쇄 페이지): [docs/qr-print.html](docs/qr-print.html) · 고해상도 이미지: [docs/qr-web-print.png](docs/qr-web-print.png)

---

## 앱 한눈에 보기

### 1. 시작 — 웰컴 · 로그인

웰컴에서 Phaser 섬 미리보기 위에 로고와 슬로건이 보입니다.  
`들어가게` → 로그인, `회원가입허게` → 회원가입 화면으로 갑니다.  
지금은 백엔드 연동 전이라(`AUTH_ENABLED=false`) 필드가 잠겨 있고, 로그인에서 바로 섬으로 들어갑니다.

<p>
<img src="docs/screenshots/00-welcome.png" width="220" alt="웰컴" />
<img src="docs/screenshots/01-login.png" width="220" alt="로그인" />
</p>

- **웰컴**: 들어가기 / 회원가입
- **로그인**: 이메일·비밀번호·자동 로그인 UI + 홈 바로 입장

---

### 2. 온보딩 — 알 인사 · 부화

알을 톡톡 두드려 인사하고, 걷기·봉그깅으로 쌓인 마음이 모여 귤새가 깨어납니다.  
`Lv.1 알 → Lv.2 새싹`

<p>
<img src="docs/screenshots/02-onboarding-egg.png" width="220" alt="알 온보딩" />
<img src="docs/screenshots/03-onboarding-hatch.png" width="220" alt="알 부화" />
</p>

---

### 3. 섬 홈 · 화산재 · 가치 실천

고치가 사는 Phaser 섬이 메인 화면입니다. XP가 쌓이면 화산이 분화하고 화산재가 덮인 뒤, 걷어지며 구역이 열립니다.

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
| 섬 | 핀치 줌·패닝, 고치 탭, XP로 구역 확장(화산재 연출) |

나침반을 누르면 오늘 실천할 활동을 고릅니다. 튜토리얼에서 나침반을 안내합니다.

<img src="docs/screenshots/13-practice.png" width="240" alt="가치 실천 튜토리얼" />

- **걷기**: 걸음 수로 자동 인증
- **봉그깅**: 카메라로 쓰레기 촬영 인증
- 메뉴에서는 온보딩·활동 튜토리얼도 다시 볼 수 있습니다

---

### 4. 걷기

오늘 걸음으로 단계별 귤·XP를 받습니다.  
목표 **10,000보**, 2,000보마다 보상(귤 10 + XP 5).  
iOS는 HealthKit, Android는 Health Connect (웹·미지원 기기는 안내 문구).

**안내**

<img src="docs/screenshots/20-walking.png" width="240" alt="걷기 안내" />

**본 화면 — 걸음·보상 슬롯**

<img src="docs/screenshots/21-walking-main.png" width="240" alt="걷기 화면" />

- 상단: 오늘 거리·칼로리·걸음 / 목표
- 하단: 단계별 귤 보상 슬롯
- `?`로 안내를 다시 열 수 있습니다

---

### 5. 봉그깅

카메라(또는 갤러리)로 쓰레기를 찍어 인증합니다.  
Gemini로 쓰레기 여부를 판별하고, 성공하면 XP가 쌓입니다. 하루 **3회**.

<p>
<img src="docs/screenshots/30-bongging.png" width="220" alt="봉그깅 카메라" />
<img src="docs/screenshots/31-bongging-help.png" width="220" alt="봉그깅 도움말" />
</p>

1. 쓰레기를 프레임 안에 두고 촬영(또는 갤러리 선택)
2. 인증되면 경험치 획득
3. 경험치가 쌓이면 고치가 자람

---

### 6. 성장 · 섬 확장

XP가 모이면 레벨업하고, 화산재 연출 뒤 섬이 넓어집니다 (동쪽 → 서쪽 숲 → 북쪽 → 남쪽).

<p>
<img src="docs/screenshots/40-levelup-lv3.png" width="220" alt="레벨업" />
<img src="docs/screenshots/53-home-expanded.png" width="220" alt="확장된 섬" />
</p>

---

### 7. 모험 보내기

서쪽 숲을 열면 고치를 모험에 보낼 수 있습니다.  
코스·시간·보상 확률이 다르고, 하루 **3회**입니다.

<img src="docs/screenshots/50-explore.png" width="240" alt="모험 코스 선택" />

| 코스 | 시간 | 보상 예시 |
|------|------|-----------|
| 작은 오름 | 2시간 | 알 / 억새 |
| 동백 숲길 | 4시간 | 알 / 동백꽃 |
| 귤꽃 과수원 | 8시간 | 알 / 귤꽃 |

시간이 끝나면 고치가 돌아오고, 숲 위 안내에서 보상을 받습니다.

<p>
<img src="docs/screenshots/51-explore-return.png" width="220" alt="모험 귀환" />
<img src="docs/screenshots/52-explore-reward.png" width="220" alt="모험 보상" />
</p>

---

### 8. 도감

발견한 귤새·생물을 모아 봅니다. 검색·정렬이 있고, 아직 못 본 친구는 실루엣으로 남습니다.

<p>
<img src="docs/screenshots/60-collection.png" width="200" alt="도감 목록" />
<img src="docs/screenshots/61-collection-detail.png" width="200" alt="도감 상세" />
<img src="docs/screenshots/62-collection-full.png" width="200" alt="도감 완성" />
</p>

- 진행도 표시 (예: 3마리 중 2마리)
- 카드 탭 → 설명·만나는 방법
- `?` 도감 도움말

---

### 9. 진화 — 가치고치

함께 지킨 제주만큼 자라면 `Lv.4 가치고치`가 됩니다. 이후 섬을 마음껏 꾸밀 수 있습니다.

<img src="docs/screenshots/70-evolution.png" width="240" alt="가치고치 진화" />

---

### 10. 상점 · 꾸미기

귤로 캐릭터·섬을 꾸밉니다. 미리보기에서 착용을 확인하고 탭을 바꿔 장식을 고릅니다.

**캐릭터 꾸미기 · 구매 · 착용**

<p>
<img src="docs/screenshots/80-shop.png" width="200" alt="상점" />
<img src="docs/screenshots/81-shop-buy.png" width="200" alt="구매 확인" />
<img src="docs/screenshots/82-shop-equip.png" width="200" alt="착용 안내" />
</p>

**착용 완료 · 섬에 반영**

<p>
<img src="docs/screenshots/83-shop-dressed.png" width="220" alt="착용된 상점 미리보기" />
<img src="docs/screenshots/90-home-dressed.png" width="220" alt="꾸민 섬 홈" />
</p>

- 탭: 캐릭터 꾸미기 / 섬 꾸미기 / 귤코인 구매
- 귤코인 구매(IAP) 탭은 아직 준비 중

---

## 주요 흐름

1. **웰컴 → 들어가기**로 섬에 들어갑니다. (백엔드 연동 전이라 로그인 없이 바로 입장)
2. **온보딩**으로 알을 만나고 이름을 짓습니다.
3. **활동 튜토리얼**로 나침반 → 가치 실천(봉그깅·걷기)을 한 바퀴 돕니다.
4. 평소에는 섬에서 고치를 키우고, 걷기·봉그깅으로 귤·XP를 모읍니다.
5. XP가 쌓이면 화산이 분화하고 **섬이 넓어집니다**. 서쪽 숲이 열리면 모험을 보낼 수 있습니다.
6. 도감·상점에서 수집·꾸미기를 하고, 성장하면 **가치고치**로 진화합니다.
7. 메뉴·`?`로 온보딩·도움말을 다시 봅니다.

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
| API | FastAPI (Python) — **예정** |
| BaaS / DB | Supabase (Auth · Postgres · Storage) — **예정** |

요약 문서: **[docs/architecture.md](docs/architecture.md)** · 편집용 HTML: [docs/architecture-diagram.html](docs/architecture-diagram.html)

---

## 아키텍처 설계

프로젝트를 처음 보는 분을 기준으로, **한 장 구성도 → 읽는 법 → 설계 근거** 순으로 정리합니다.

### 0. 한 장으로 보기

![가치고치 시스템 아키텍처](docs/architecture-overview-ai-v2.jpg)

| 표기 | 의미 |
|------|------|
| 실선 박스 · 실선 화살표 | 지금 앱에서 동작하는 부분 |
| 점선 박스 · 점선 화살표 · `PLANNED` | 예정 (FastAPI / Supabase / 서버 배포) |

**왼쪽 → 오른쪽 흐름**

1. **Mobile** — 사용자가 폰에서 앱을 실행합니다 (`HTTPS`).
2. **Expo App** — 화면·상태·게임이 여기에 모입니다.
   - `Expo` / `React Native` / `Expo Router` / `TypeScript` — 앱 뼈대
   - `Phaser` (WebView) ↔ `PlayState` — 섬 게임과 앱 UI를 `postMessage`로 연결
   - `AsyncStorage` — **현재 진실의 원천(SoT)**. 온보딩·섬·걷기·보상은 기기 로컬에 저장
   - `Gemini` — 봉그깅 쓰레기 판별
   - `HealthKit` / Health Connect — 걷기 데이터
3. **Backend (예정)** — `Expo App --REST--> FastAPI --DB--> Supabase`  
   계정·동기화·보상 권위를 서버로 옮길 자리입니다. (`Auth` · `Postgres` · `Storage`)
4. **하단 빌드** — `EAS` → `iOS · Android` → `Expo App` → (예정) `Server Deploy`

지금은 **로컬 우선**입니다. 서버 연동 전에는 AsyncStorage만으로 플레이가 되고, 연동 후에는 서버가 권위·로컬은 캐시가 됩니다. API 자리는 `lib/*-api.ts` + `EXPO_PUBLIC_API_URL` 에 준비돼 있습니다.

### 1. 요구사항 · 가정

| 구분 | 내용 |
|------|------|
| 문제 | 환경 실천(걷기·쓰레기 줍기)이 지속되기 어렵다 |
| 목표 | 실천 → 보상(귤·XP) → 섬·고치 성장으로 습관을 게임화 |
| 핵심 기능 | 온보딩, 섬(Phaser), 걷기, 봉그깅(Gemini), 모험, 상점·도감, (예정) 계정 동기화 |
| 가정 | 소규모 팀(학부·부트캠프 수준), MVP는 **로컬 우선 → FastAPI/Supabase 연동**, 초기 사용자는 수백 명대, 월 인프라 비용은 최소화(Supabase free/pro + FastAPI 단일 인스턴스) |
| 미정 | 배포 URL, 푸시·소셜 로그인 필수 여부 — 확정되면 이 섹션만 갱신 |

아키텍처에 영향 큰 점: **보상 권위는 서버로**, 섬 연출은 **클라(Phaser)**, 건강·카메라는 **네이티브**, 봉그깅 AI는 **Gemini**.

### 2. 스타일 선정

**모듈러 모놀리스 (FastAPI 한 서비스 + Supabase)** 를 고릅니다.

| 후보 | 왜 지금 아닌가 |
|------|----------------|
| 마이크로서비스 | 팀·일정 대비 운영 비용이 큼 |
| 순수 BaaS만 (Edge Function만) | 보상·탐험 RNG·일일 한도 등 비즈니스 로직이 FastAPI에 모이는 편이 명확 |
| 풀 클라만 | 계정·부정 사용·멀티 디바이스에 취약 → 연동 단계에서 서버 권위 필요 |

대안: 초기에 Supabase RLS + Edge만 쓰고 FastAPI를 나중에 넣는 것도 가능하나, 이미 `lib/*-api.ts` 스텁이 있으므로 **FastAPI를 게이트웨이로** 두는 구성이 이 레포와 맞습니다.

### 3. 시스템 구성 (요약)

```mermaid
flowchart LR
  U[유저 모바일] --> App[Expo App]
  App --> Phaser[Phaser WebView]
  App --> AS[AsyncStorage]
  App --> HK[HealthKit / Health Connect]
  App --> Cam[Camera]
  Cam --> Gem[Gemini]
  App -->|REST JWT 예정| API[FastAPI]
  API --> SB[(Supabase\nAuth / Postgres / Storage)]
```

구성도 이미지·레이어 표: [docs/architecture.md](docs/architecture.md)

### 4. 기술 스택

| 영역 | 선택 | 이유 | 대안 |
|------|------|------|------|
| 프론트 | Expo / RN / Expo Router | 이미 구현·EAS 배포 | Flutter (재작성 비용 큼) |
| 섬 | Phaser 3 + WebView | 픽셀·연출 자유도 | RN Skia만 (이관 비용) |
| API | FastAPI | 팀 선택·OpenAPI·비동기 | Nest / Django |
| DB·Auth | Supabase Postgres + Auth | 인증·DB·Storage 일체 | 자체 Postgres + Firebase Auth |
| 로컬 | AsyncStorage | 오프라인·연동 전 기본 | SQLite (복잡도↑) |
| AI | Gemini | 봉그깅 판별 이미 연동 | 서버 경유 Gemini (키 노출↓, 추후 권장) |
| 배포(앱) | EAS | iOS/Android 클라우드 빌드 | 로컬 Xcode만 |
| 배포(API) | (가정) Render / Fly / Railway 단일 인스턴스 | 비용·단순 | AWS ECS (과설계) |
| 관측 | 앱 로그 + Supabase 대시보드 → 이후 Sentry | MVP 단순 | Datadog 등 |

### 5. 데이터 (핵심)

서버 연동 시 Postgres에 둘 핵심 엔티티(초안):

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

- **일관성**: 보상 지급은 FastAPI 트랜잭션(또는 DB 함수)에서 **멱등 키**(유저+날짜+티어)로 처리. 클라는 낙관적 UI 후 서버 결과로 보정.
- 연동 전: 진실의 원천 = AsyncStorage. 연동 후: **서버가 권위**, 로컬은 캐시.

### 6. 모듈 · API (초안)

| 모듈 | 책임 |
|------|------|
| Auth | 가입·로그인·JWT (Supabase Auth ↔ 앱 `AUTH_ENABLED`) |
| Walking | 걸음 동기화·티어 보상 |
| Bongging | 인증 횟수·XP (이미지 판별은 클라 Gemini → 추후 서버 프록시 권장) |
| Explore | 파견·만료·보상 롤 |
| Island / Play | 성장·구역·착용·인벤 동기화 |
| Collection / Shop | 도감 해금·구매 검증 |

핵심 API (예시):

- `POST /auth/...` (또는 Supabase 클라 SDK 직접 + FastAPI는 user JWT 검증)
- `POST /walking/records`
- `POST /bongging/certifications`
- `POST /explore/trips` · `POST /explore/trips/{id}/claim`
- `GET/PUT /play-state`

FE 스텁: `lib/walking-api.ts`, `lib/explore-api.ts` → 베이스 `EXPO_PUBLIC_API_URL`.

BE 디렉터리 예시:

```text
app/
  main.py
  api/          # routers: walking, explore, bongging, play
  core/         # settings, security(JWT)
  services/     # 보상·탐험 로직
  db/           # supabase client
```

### 7. 비기능

| 항목 | 전략 |
|------|------|
| 확장성 | MVP는 수직 확장(인스턴스 1). 병목은 Gemini·DB 쿼리부터 |
| 성능 | 섬은 로컬 렌더. API는 보상·동기화만. 목표: 동기화 API p95 &lt; 1s (가정) |
| 가용성 | Supabase managed + API 재시작. 오프라인 시 로컬 플레이 유지 |
| 보안 | 보상·구매는 서버 검증. Gemini 키는 가능하면 서버 프록시. HTTPS·JWT |
| 장애 | API 실패 시 로컬 큐/재시도, 사용자에게는 “나중에 동기화” |

### 8. 배포 · 운영

| 환경 | 앱 | API / DB |
|------|-----|----------|
| local | Expo dev / `expo run:*` | FastAPI localhost + Supabase 프로젝트(dev) |
| preview | EAS preview | staging API URL |
| production | EAS production | prod API + prod Supabase |

로깅: FastAPI stdout → 호스트 로그. 이후 Sentry(앱·API). 알림은 치명 오류만.

### 9. 리스크 · 트레이드오프

| 리스크 | 완화 |
|--------|------|
| Gemini 키 클라 노출 | 서버 프록시로 이전 |
| 로컬↔서버 상태 충돌 | 서버 last-write / 버전 필드, 보상은 서버 멱등 |
| WebView·라우팅 이슈 (`/` 충돌) | `ISLAND_HOME=/(tabs)/island` 유지 |
| 과설계 | 큐·MSA·복잡한 CQRS는 MVP에서 제외 |

포기한 것: 실시간 멀티플레이, 마이크로서비스, 초기부터 글로벌 멀티 리전.

### 10. 로드맵

1. **지금 (클라 MVP)** — 로컬 루프 안정화, EAS 빌드, 온보딩·섬·걷기·봉그깅·모험·상점  
2. **Auth** — Supabase Auth + `AUTH_ENABLED`, 프로필  
3. **동기화** — FastAPI에 walking / explore / play-state, 멱등 보상  
4. **강화** — Gemini 서버 프록시, 봉그깅 일일 한도 서버화, Sentry  
5. **확장** — 푸시·퀘스트·IAP 등 제품 우선순위에 따라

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

### 웹 (Vercel)

현재 웹 체험 주소: [https://gachi-gochi-fe.vercel.app/](https://gachi-gochi-fe.vercel.app/)

QR: [docs/qr-web.png](docs/qr-web.png) · 출력용: [docs/qr-print.html](docs/qr-print.html)

### 앱 스토어 (EAS)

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

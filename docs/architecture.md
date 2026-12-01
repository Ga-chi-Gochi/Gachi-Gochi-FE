# 가치고치 아키텍처

구성도 → 읽는 법 → 설계 근거 → 데이터·모듈 → 비기능·로드맵 순입니다.  
README의 짧은 기술 스택 표: **[README — 기술 스택 · 아키텍처](../README.md#기술-스택--아키텍처)**

편집용 HTML: [architecture-diagram.html](architecture-diagram.html)

---

## 한 장으로 보기

![가치고치 시스템 아키텍처](architecture-overview-ai-v2.jpg)

| 표기 | 의미 |
|------|------|
| 실선 박스 · 실선 화살표 | 지금 앱에서 동작하는 부분 |
| 점선 박스 (External · Runtime) | 기기/외부 SaaS · 런타임 경계 |
| `AI 판별` | **Backend → Gemini** (앱이 Gemini를 직접 호출하지 않음) |
| `REST · 봉그깅` | Expo App → Supabase Edge Functions |
| `건강 데이터` | Expo App ↔ HealthKit / Health Connect |
| `앱 배포` | EAS Build → iOS · Android → Expo App |

### 블록 구성 (다이어그램 기준)

| 블록 | 내용 |
|------|------|
| **Expo App** | Expo · React Native · TypeScript · Expo Router / `IslandGame`(Phaser · WebView) ↔ `PlayStateProvider`(전역 플레이 상태, `postMessage`) / `AsyncStorage`(기기 로컬 · **SoT**) |
| **External** | `Gemini`(Vision API · **서버 전용**) · `HealthKit / Health Connect`(걷기 데이터) |
| **Backend** | `Supabase` — Edge Functions (Deno · TypeScript), **서울** |
| **Build & Deploy** | `EAS Build`(Expo 네이티브 빌드) → `iOS · Android`(스토어 배포) · `Server Deploy` = Supabase(서울) |

### 흐름 요약

1. **Mobile** — 사용자가 폰에서 앱을 실행합니다.
2. **Expo App** — 화면·상태·게임이 여기에 모입니다. 섬은 Phaser WebView, 저장은 AsyncStorage.
3. **Backend** — 봉그깅 사진은 앱이 REST로 보내고, **Edge Functions가 Gemini를 호출**해 판별합니다. Gemini API 키는 서버에만 있습니다.
4. **Build** — `EAS` → 스토어 배포 · 서버는 Supabase(서울).

```mermaid
flowchart LR
  U[유저 모바일] --> App[Expo App]
  App --> Phaser[Phaser WebView]
  App --> AS[AsyncStorage]
  App <-->|건강 데이터| HK[HealthKit / Health Connect]
  App -->|REST · 봉그깅| SB[Supabase Edge Functions]
  SB --> DB[(Auth / Postgres / Storage)]
  SB -->|AI 판별| Gem[Gemini]
  EAS[EAS Build] -->|앱 배포| App
  EAS --> Store[iOS · Android]
  Deploy[Server Deploy] --> SB
```

```text
유저 ──► Expo App (RN · Router · Phaser · AsyncStorage)
            │ REST · 봉그깅              │ 건강 데이터
            ▼                            ▼
     Supabase Edge Functions      HealthKit / Health Connect
     (Deno · TypeScript · 서울)
            │ AI 판별
            ▼
         Gemini (Vision · 서버 전용 키)

EAS Build → iOS · Android → Expo App
Server Deploy = Supabase (서울)
```

클라 로컬은 **AsyncStorage**, API는 Edge Functions(`lib/*-api.ts` + `EXPO_PUBLIC_API_URL`)로 붙습니다.

---

## 레이어 · 경로

| 레이어 | 역할 | 대표 경로 |
|--------|------|-----------|
| 화면 | Expo Router | `app/` |
| UI · 온보딩 | 픽셀 UI, 가이드 | `components/` |
| 섬 | Phaser ↔ WebView | `game/`, `components/island/` |
| 상태 | 성장·XP·탐험 | `components/play-state.tsx` |
| 로컬 저장 | 온보딩·걷기·섬 | `lib/*-state.ts` |
| API | Supabase Edge Functions | `lib/walking-api.ts`, `lib/explore-api.ts` |
| 백엔드 | Edge Functions (Deno · TS) | 서울 리전 |

섬 홈 경로: `ISLAND_HOME` = `/(tabs)/island` (`constants/routes.ts`)

---

## 왜 Edge Functions인가

| 후보 | 왜 지금 아닌가 |
|------|----------------|
| 마이크로서비스 | 팀·일정 대비 운영 비용이 큼 |
| 별도 FastAPI 게이트웨이 | 이미 Edge Functions로 API 운영 중 · 이중 스택 불필요 |
| 풀 클라만 | 계정·부정 사용·Gemini 키 노출·멀티 디바이스에 취약 |

가정: 소규모 팀 MVP · **로컬 우선 + Supabase(서울) Edge Functions** · 인프라 비용 최소화.

아키텍처에 영향 큰 점: **보상 권위는 서버로**, 섬 연출은 **클라(Phaser)**, 건강·카메라는 **네이티브**, 봉그깅 AI는 **서버 경유 Gemini**.

---

## 데이터 · 모듈 (초안)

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

---

## 비기능 · 리스크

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

---

## 로드맵

1. **지금** — 로컬 루프 · EAS · 온보딩·섬·걷기·봉그깅·모험·상점
2. **Auth** — Supabase Auth + `AUTH_ENABLED`
3. **동기화** — walking / explore / play-state 멱등 보상
4. **강화** — 봉그깅 일일 한도 서버화 · Sentry
5. **확장** — 푸시·퀘스트·IAP

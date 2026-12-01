# 가치고치 아키텍처 (요약)

구성도·레이어만 정리합니다. 설계 근거·API·로드맵은 **[README — 아키텍처 설계](../README.md#아키텍처-설계)** 를 보세요.

---

## 구성도

![가치고치 시스템 아키텍처](architecture-overview-ai-v2.jpg)

발표·README용 고해상도(16:9): [architecture-diagram.html](architecture-diagram.html)

```text
유저 ──HTTPS──► [ Gachi-Gochi Runtime ]
                  Expo App (RN · Router · Phaser · AsyncStorage · Gemini/Health)
                       │ REST (예정)
                       ▼
                  FastAPI ──DB──► Supabase (Auth · Postgres · Storage)
                  EAS Build → iOS/Android → Expo App  [서버 배포 예정]
```

지금은 클라가 **AsyncStorage** 로 동작하고, 서버는 `lib/*-api.ts` + `EXPO_PUBLIC_API_URL` 에 붙입니다.

---

## 레이어 · 경로

| 레이어 | 역할 | 대표 경로 |
|--------|------|-----------|
| 화면 | Expo Router | `app/` |
| UI · 온보딩 | 픽셀 UI, 가이드 | `components/` |
| 섬 | Phaser ↔ WebView | `game/`, `components/island/` |
| 상태 | 성장·XP·탐험 | `components/play-state.tsx` |
| 로컬 저장 | 온보딩·걷기·섬 | `lib/*-state.ts` |
| API 스텁 | FastAPI 연동 자리 | `lib/walking-api.ts`, `lib/explore-api.ts` |
| 백엔드 | FastAPI + Supabase | (서버 레포) |

섬 홈 경로: `ISLAND_HOME` = `/(tabs)/island` (`constants/routes.ts`)

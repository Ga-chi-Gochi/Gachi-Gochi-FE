# 가치고치 아키텍처 (요약)

구성도·레이어만 정리합니다. 설계 근거·API·로드맵은 **[README — 기술 스택 · 아키텍처](../README.md#기술-스택--아키텍처)** 를 보세요.

---

## 구성도

![가치고치 시스템 아키텍처](architecture-overview-ai-v2.jpg)

발표·README용 고해상도(16:9): [architecture-diagram.html](architecture-diagram.html)

```text
유저 ──HTTPS──► [ Gachi-Gochi Runtime ]
                  Expo App (RN · Router · Phaser · AsyncStorage · Health)
                       │ REST
                       ▼
                  Supabase Edge Functions (Deno · TypeScript)  [서울]
                       │ AI 판별
                       ▼
                  Gemini (Vision API · 서버 전용 키)
                  EAS Build → iOS/Android → Expo App · Server Deploy = Supabase(서울)
```

클라 로컬은 **AsyncStorage**, API는 Supabase Edge Functions(`lib/*-api.ts` + `EXPO_PUBLIC_API_URL`)로 붙습니다.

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
| 백엔드 | Supabase Edge Functions | 서울 리전 |

섬 홈 경로: `ISLAND_HOME` = `/(tabs)/island` (`constants/routes.ts`)

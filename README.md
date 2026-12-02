# 가치고치 (Gachi Gochi)

걸음과 쓰레기 줍기(봉그깅)로 고치를 키우는 제주·픽셀 감성 모바일 앱입니다.  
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

성장·보상 데이터는 현재 **기기 로컬(AsyncStorage)** 에 저장되고, 봉그깅 사진 판별만 **Supabase 서버**와 연동되어 있습니다.  
흐름: 웰컴 → 온보딩 → 튜토리얼 → 가치 실천(걷기·봉그깅) → 성장·섬 확장 · 모험 · 상점 · 도감 · 진화

> 스크린샷은 최신 시연 영상(iOS 실기기)에서 캡처했습니다. (`docs/screenshots/demo/`)

### 1. 시작 · 온보딩

웰컴에서 `들어가게`로 시작합니다. 알에게 인사하고 이름을 지어 줍니다.  
(지금은 `AUTH_ENABLED=false`라 로그인 없이 바로 섬으로 들어갑니다.)

<p>
<img src="docs/screenshots/demo/01-welcome.png" width="200" alt="웰컴" />
<img src="docs/screenshots/demo/45-island-arrive.png" width="200" alt="섬 도착 · 알 만나기" />
<img src="docs/screenshots/demo/02-egg-intro.png" width="200" alt="알 인사" />
</p>

<p>
<img src="docs/screenshots/demo/03-egg-name.png" width="200" alt="알 이름 짓기" />
<img src="docs/screenshots/demo/46-name-picked.png" width="200" alt="이름 정하기 완료" />
</p>

### 2. 튜토리얼

처음 한 번, 앞으로 할 수 있는 일 · 나침반 · 봉그깅 · 걷기 · 성장을 하나씩 짚어 줍니다.

<p>
<img src="docs/screenshots/demo/04-tutorial-guide.png" width="200" alt="할 수 있는 일 안내" />
<img src="docs/screenshots/demo/05-tutorial-compass.png" width="200" alt="나침반 안내" />
<img src="docs/screenshots/demo/06-tutorial-bong.png" width="200" alt="봉그깅 안내" />
<img src="docs/screenshots/demo/07-tutorial-walk.png" width="200" alt="걷기 안내" />
</p>

<p>
<img src="docs/screenshots/demo/47-tutorial-walk-screen.png" width="200" alt="걷기 화면 안내" />
<img src="docs/screenshots/demo/09-walk-intro.png" width="200" alt="알은 제가 깨워 드릴게요" />
<img src="docs/screenshots/demo/12-growth-guide.png" width="200" alt="이제 마음껏 키워 보세요" />
</p>

### 3. 섬 홈 · 메뉴

고치가 사는 Phaser 섬이 메인입니다. 핀치 줌·패닝으로 섬을 둘러보고 고치를 탭할 수 있습니다.

| 위치 | 기능 |
|------|------|
| 왼쪽 위 | 레벨 · XP 바 · 귤 잔액 |
| 오른쪽 위 | 메뉴 · 상점 · 도감 · 도움말(`?`) |
| 오른쪽 아래 | 나침반 → **가치 실천**(걷기 / 봉그깅) |
| 섬 | 핀치 줌·패닝, 고치 탭, XP로 구역 확장 |

메뉴에서 내 정보 · 알림 설정 · 도움말 · 로그아웃과 배경음 · 효과음을 켜고 끌 수 있습니다.

<p>
<img src="docs/screenshots/demo/13-home-sprout.png" width="200" alt="섬 홈" />
<img src="docs/screenshots/demo/53-help-guide.png" width="200" alt="? 버튼 · 섬 도움말 가이드" />
<img src="docs/screenshots/demo/30-home-menu.png" width="200" alt="메뉴 · 소리 설정" />
<img src="docs/screenshots/demo/44-home-zoom.png" width="200" alt="섬 확대" />
</p>

### 4. 걷기

목표 **10,000보**, 2,000보마다 보상(귤 10 + XP 5).  
iOS HealthKit · Android Health Connect (웹·미지원 기기는 안내).

<p>
<img src="docs/screenshots/demo/08-health-permission.png" width="200" alt="건강 데이터 권한" />
<img src="docs/screenshots/demo/49-walk-guide-1.png" width="200" alt="걷기 안내 1" />
<img src="docs/screenshots/demo/14-walk-guide.png" width="200" alt="걷기 안내 2" />
<img src="docs/screenshots/demo/15-walk-reward.png" width="200" alt="걷기 보상" />
</p>

### 5. 성장 · 진화

걷기·봉그깅으로 쌓인 XP로 `Lv.1 알 → Lv.2 새싹 → Lv.3 성장 → Lv.4 가치고치`로 자랍니다.

<p>
<img src="docs/screenshots/demo/10-egg-stage.png" width="200" alt="알 성장" />
<img src="docs/screenshots/demo/11-sprout-evolve.png" width="200" alt="새싹으로 진화" />
<img src="docs/screenshots/demo/48-egg-hatched.png" width="200" alt="알이 깨어났수다" />
<img src="docs/screenshots/demo/16-evolve-lv3.png" width="200" alt="Lv.3 성장" />
</p>

<p>
<img src="docs/screenshots/demo/40-evolve-lv4.png" width="200" alt="Lv.4 진화 연출" />
<img src="docs/screenshots/demo/41-gochi-awake.png" width="200" alt="가치고치 완성" />
</p>

### 6. 섬 확장

XP가 차면 화산재 연출 후 섬이 넓어집니다 (동쪽 → 서쪽 숲 → 북쪽 → 남쪽). `Lv.4` 이후엔 섬을 마음껏 꾸밀 수 있습니다.

<p>
<img src="docs/screenshots/demo/17-island-lv3.png" width="200" alt="확장 전 섬" />
<img src="docs/screenshots/demo/50-volcano-erupt.png" width="200" alt="화산 분화" />
<img src="docs/screenshots/demo/51-volcano-ash.png" width="200" alt="화산재 연출" />
<img src="docs/screenshots/demo/18-island-expanded.png" width="200" alt="확장된 섬" />
</p>

### 7. 봉그깅

카메라(또는 갤러리)로 쓰레기 인증 · 서버(Supabase)가 Gemini로 판별 · 하루 **3회**.  
찍은 사진은 확인 화면에서 틀에 넣어 보여주고, `인증허게`를 누르면 판별합니다.

<p>
<img src="docs/screenshots/demo/19-bong-camera-permission.png" width="200" alt="카메라 권한" />
<img src="docs/screenshots/demo/20-bong-camera.png" width="200" alt="봉그깅 카메라" />
<img src="docs/screenshots/demo/21-bong-confirm.png" width="200" alt="사진 확인" />
<img src="docs/screenshots/demo/22-bong-loading.png" width="200" alt="판별 중" />
<img src="docs/screenshots/demo/52-bong-reward.png" width="200" alt="인증 완료 · 보상" />
</p>

### 8. 모험 보내기

서쪽 숲 해금 후 모험 가능 · 하루 **3회**. 고치를 보내면 섬 숲 위에 남은 시간이 표시되고, 돌아오면 보상을 받습니다.

<p>
<img src="docs/screenshots/demo/23-explore-open.png" width="200" alt="탐험 열림" />
<img src="docs/screenshots/demo/24-explore-forest-guide.png" width="200" alt="숲 안내" />
<img src="docs/screenshots/demo/25-explore-course.png" width="200" alt="모험 코스 선택" />
<img src="docs/screenshots/demo/26-explore-select-gochi.png" width="200" alt="보낼 고치 선택" />
</p>

| 코스 | 시간 | 보상 예시 |
|------|------|-----------|
| 작은 오름 | 2시간 | 알 / 억새 |
| 동백 숲길 | 4시간 | 알 / 동백꽃 |
| 귤꽃 과수원 | 8시간 | 알 / 귤꽃 |

<p>
<img src="docs/screenshots/demo/27-explore-tutorial.png" width="200" alt="모험 안내" />
<img src="docs/screenshots/demo/28-explore-sent.png" width="200" alt="모험 출발" />
<img src="docs/screenshots/demo/29-explore-reward.png" width="200" alt="모험 보상" />
</p>

### 9. 상점 · 꾸미기

귤로 캐릭터(모자·선글라스·리본)와 섬(식물·조각상) 꾸미기 · `귤코인 사기` 탭에서 귤코인 상품을 확인할 수 있습니다 (결제 연동은 준비 중).

<p>
<img src="docs/screenshots/demo/31-shop-buy.png" width="200" alt="구매 확인" />
<img src="docs/screenshots/demo/32-shop-bought.png" width="200" alt="구매 완료" />
<img src="docs/screenshots/demo/33-shop-ribbon.png" width="200" alt="리본 착용 확인" />
<img src="docs/screenshots/demo/34-shop-dressed.png" width="200" alt="착용한 모습" />
</p>

<p>
<img src="docs/screenshots/demo/35-decor-map.png" width="200" alt="섬 꾸미기 위치 선택" />
<img src="docs/screenshots/demo/36-decor-select.png" width="200" alt="섬 꾸미기 아이템" />
<img src="docs/screenshots/demo/37-decor-place.png" width="200" alt="섬 꾸미기 배치" />
<img src="docs/screenshots/demo/54-shop-coin.png" width="200" alt="귤코인 사기 탭" />
<img src="docs/screenshots/demo/38-island-decorated.png" width="200" alt="꾸민 섬" />
<img src="docs/screenshots/demo/56-island-zoom-gochi.png" width="200" alt="확대해서 보는 꾸민 고치" />
</p>

### 10. 도감

발견한 귤새·생물을 수집 · 미발견은 실루엣.

<p>
<img src="docs/screenshots/demo/55-collection-select.png" width="200" alt="도감 · 캐릭터 선택" />
<img src="docs/screenshots/demo/39-collection-detail.png" width="200" alt="새싹 도감 상세" />
<img src="docs/screenshots/demo/43-collection-detail-adult.png" width="200" alt="가치고치 도감 상세" />
<img src="docs/screenshots/demo/42-collection-list.png" width="200" alt="도감 목록" />
</p>

---

## 아직 준비 중인 것

- 백엔드 로그인·회원가입 (`AUTH_ENABLED=false`, UI만)
- 서버 동기화(걷기·보상·도감 등) — 봉그깅 사진 판별만 Supabase 연동 완료, 그 외 성장·보상 데이터는 지금 로컬만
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

# 가치고치 (Gachi Gochi)

걸음과 쓰레기 줍기(봉그깅)로 **귤새(고치)**를 키우는 제주·픽셀 감성 모바일 앱입니다.  
섬에서 고치를 돌보고, 걷기로 귤·경험치를 모으며, 봉그깅으로 인증하고, XP가 쌓이면 섬이 넓어집니다.

Expo SDK 58 · Expo Router · Phaser 섬 · 픽셀 UI

스크린샷은 **실기기(iPhone)** 풀 스크린입니다. README에서는 폭을 줄여 보여 줍니다.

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

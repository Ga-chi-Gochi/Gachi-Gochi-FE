// 백엔드 로그인·회원가입이 붙으면 true로 바꾼다. false면 앱은 홈으로 바로 들어간다.
export const AUTH_ENABLED = false;

/**
 * false면 /login · /signup 만 비활성 (웰컴으로 되돌림).
 * 웰컴(/welcome)은 그대로 두고, 들어가게/회원가입 버튼은 섬으로 바로 진입.
 * 다시 켤 때 true.
 */
export const AUTH_PAGES_ENABLED = false;

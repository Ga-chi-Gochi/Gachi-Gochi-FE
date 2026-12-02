// 봉그깅 판별 결과 모양. 경험치·성장 계산은 서버(Gachi-Gochi-BE _shared/rewards.ts)가 한다.

export type BonggingItem = { name: string; count: number; confidence: number };

export type BonggingVerification = {
  status: 'success' | 'failure';
  items: BonggingItem[];
  xp: number;
  growthStacks: number;
  message: string;
};

export const localFailureVerification: BonggingVerification = {
  status: 'failure',
  items: [],
  xp: 0,
  growthStacks: 0,
  message: '이번 사진에서는 쓰레기를 확인하지 못했어요.',
};

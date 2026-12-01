// 와이어프레임 9칸 판·버튼 그림의 곧은 변을 색 띠로 적은 것 (그림에서 뽑음, 단위: 그림 px).
// NineSliceImage 가 모서리만 그림으로 그리고 변·가운데는 이 색으로 칠해, 늘린 그림 조각 사이에 가는 선(이음새)이 안 생기게 한다.
// inset: 모서리 칸 크기(그림 px). 그림을 바꾸면 이 값도 다시 뽑아야 한다.
export type WireStripe = [color: string, px: number];
export type WireSlices = { inset: number; top: WireStripe[]; bottom: WireStripe[]; left: WireStripe[]; right: WireStripe[]; center: string };

export const wireSlices = {
  popupPanel: { inset: 20, top: [['#2B1D14', 2], ['#D39B62', 2], ['#B07A48', 4], ['#2B1D14', 2], ['#FFF3D6', 2], ['#F6E3B8', 8]], bottom: [['#F6E3B8', 2], ['#E3C48F', 2], ['#2B1D14', 2], ['#B07A48', 4], ['#8A5A34', 2], ['#2B1D14', 2], ['#5E3B20', 4], ['#2B1D14', 2]], left: [['#2B1D14', 2], ['#B07A48', 6], ['#2B1D14', 2], ['#F6E3B8', 10]], right: [['#F6E3B8', 10], ['#2B1D14', 2], ['#B07A48', 6], ['#2B1D14', 2]], center: '#F6E3B8' },
  btnTextPrimary: { inset: 12, top: [['#2B1D14', 2], ['#9AD66F', 2], ['#5BB04A', 8]], bottom: [['#5BB04A', 4], ['#3E8E3A', 2], ['#2B1D14', 2], ['#2A6A2B', 2], ['#2B1D14', 2]], left: [['#2B1D14', 2], ['#5BB04A', 10]], right: [['#5BB04A', 10], ['#2B1D14', 2]], center: '#5BB04A' },
  btnTextSecondary: { inset: 12, top: [['#2B1D14', 2], ['#FFF3D6', 2], ['#F6E3B8', 8]], bottom: [['#F6E3B8', 4], ['#E3C48F', 2], ['#2B1D14', 2], ['#C9A46A', 2], ['#2B1D14', 2]], left: [['#2B1D14', 2], ['#F6E3B8', 10]], right: [['#F6E3B8', 10], ['#2B1D14', 2]], center: '#F6E3B8' },
  btnTextSmall: { inset: 12, top: [['#2B1D14', 2], ['#FFF3D6', 2], ['#F6E3B8', 8]], bottom: [['#F6E3B8', 4], ['#E3C48F', 2], ['#2B1D14', 2], ['#C9A46A', 2], ['#2B1D14', 2]], left: [['#2B1D14', 2], ['#F6E3B8', 10]], right: [['#F6E3B8', 10], ['#2B1D14', 2]], center: '#F6E3B8' },
} satisfies Record<string, WireSlices>;

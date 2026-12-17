/** Western Electric 관리 규칙 설명 (API의 detect_violations와 번호가 같음) */
export const RULE_DESCRIPTIONS: Record<number, string> = {
  1: "규칙 1: 1점이 관리한계(3σ) 밖",
  2: "규칙 2: 연속 3점 중 2점이 같은 쪽 2σ 밖",
  3: "규칙 3: 연속 5점 중 4점이 같은 쪽 1σ 밖",
  4: "규칙 4: 연속 8점이 중심선 같은 쪽",
};

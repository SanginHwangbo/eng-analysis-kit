/**
 * 차트 색상 토큰 (라이트/다크 각각 지정)
 * dataviz 기본 팔레트에서 검증된 값을 쓰고, 다크 모드는 자동 반전이 아니라 따로 고른 단계를 씁니다.
 * - series: 범주 색상 슬롯 1~2 (파랑, 주황) — 계열 식별용
 * - critical: 상태 색상 (관리 규칙 위반 등) — 항상 아이콘/기호/라벨과 함께 사용
 * - reference: 관리한계·규격 등 기준선 — 보조 텍스트 색, 점선
 */
export interface ChartTheme {
  textPrimary: string;
  textSecondary: string;
  grid: string;
  axisLine: string;
  hoverBackground: string;
  series1: string;
  series2: string;
  critical: string;
  reference: string;
}

/** 라이트 모드 차트 토큰 */
const lightTheme: ChartTheme = {
  textPrimary: "#191919",
  textSecondary: "#666666",
  grid: "#ececec",
  axisLine: "#d4d4d4",
  hoverBackground: "#ffffff",
  series1: "#257de0",
  series2: "#f47230",
  critical: "#dc3c3d",
  reference: "#666666",
};

/** 다크 모드 차트 토큰 */
const darkTheme: ChartTheme = {
  textPrimary: "#efefef",
  textSecondary: "#9c9c9c",
  grid: "#2a2a2a",
  axisLine: "#404040",
  hoverBackground: "#262626",
  series1: "#338ced",
  series2: "#e76624",
  critical: "#dc3c3d",
  reference: "#9c9c9c",
};

/**
 * 테마 이름으로 차트 토큰을 고릅니다.
 * @param resolvedTheme next-themes의 resolvedTheme ("light" | "dark" | undefined)
 */
export function getChartTheme(resolvedTheme: string | undefined): ChartTheme {
  return resolvedTheme === "dark" ? darkTheme : lightTheme;
}

/**
 * 숫자를 고정 소수 자릿수 문자열로 바꿉니다 (null이면 "–").
 * @param value 값
 * @param digits 소수 자릿수
 */
export function formatNumber(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "–";
  return value.toLocaleString("ko-KR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

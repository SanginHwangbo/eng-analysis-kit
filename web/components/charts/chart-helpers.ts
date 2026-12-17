import type { Annotation, Shape } from "plotly.js-dist-min";
import type { ChartTheme } from "@/lib/chart-theme";
import { formatNumber } from "@/lib/chart-theme";

/** 기준선 정의 (관리한계, 규격, 목표 등) */
export interface ReferenceLine {
  /** 선 이름 (예: UCL, LSL) */
  name: string;
  /** 값 */
  value: number;
  /** y축 이름 (서브플롯이면 "y2" 등) */
  yref?: "y" | "y2";
}

/**
 * 가로 기준선을 만듭니다: 1.5px 점선, 보조 텍스트 색, 오른쪽 끝에 "이름 값" 라벨
 * @param lines 기준선 목록
 * @param theme 차트 토큰
 * @param digits 라벨 소수 자릿수
 */
export function horizontalReferenceLines(
  lines: ReferenceLine[],
  theme: ChartTheme,
  digits = 3,
): { shapes: Partial<Shape>[]; annotations: Partial<Annotation>[] } {
  return {
    shapes: lines.map((line) => ({
      type: "line",
      xref: "paper",
      x0: 0,
      x1: 1,
      yref: line.yref ?? "y",
      y0: line.value,
      y1: line.value,
      line: { color: theme.reference, width: 1.5, dash: "dash" },
      layer: "below",
    })),
    annotations: lines.map((line) => ({
      xref: "paper",
      x: 1,
      xanchor: "left",
      yref: line.yref ?? "y",
      y: line.value,
      text: `${line.name} ${formatNumber(line.value, digits)}`,
      showarrow: false,
      font: { color: theme.textSecondary, size: 11 },
    })),
  };
}

/**
 * 세로 기준선을 만듭니다 (히스토그램의 규격 한계 등). 위쪽 끝에 라벨을 둡니다.
 * @param lines 기준선 목록
 * @param theme 차트 토큰
 * @param digits 라벨 소수 자릿수
 */
export function verticalReferenceLines(
  lines: ReferenceLine[],
  theme: ChartTheme,
  digits = 3,
): { shapes: Partial<Shape>[]; annotations: Partial<Annotation>[] } {
  return {
    shapes: lines.map((line) => ({
      type: "line",
      yref: "paper",
      y0: 0,
      y1: 1,
      xref: "x",
      x0: line.value,
      x1: line.value,
      line: { color: theme.reference, width: 1.5, dash: "dash" },
      layer: "above",
    })),
    annotations: lines.map((line) => ({
      yref: "paper",
      y: 1,
      yanchor: "bottom",
      xref: "x",
      x: line.value,
      text: `${line.name} ${formatNumber(line.value, digits)}`,
      showarrow: false,
      font: { color: theme.textSecondary, size: 11 },
    })),
  };
}

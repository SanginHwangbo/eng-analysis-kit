"use client";

import type { Config, Data, Layout, LayoutAxis } from "plotly.js-dist-min";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { getChartTheme, type ChartTheme } from "@/lib/chart-theme";
import { cn } from "@/lib/utils";

/** Plot 속성 */
interface PlotProps {
  /** Plotly trace 목록 */
  data: Data[];
  /** 레이아웃 (공통 테마 위에 덮어씀) */
  layout?: Partial<Layout>;
  /** 차트 높이(px) */
  height?: number;
  /** 스크린리더용 차트 설명 */
  ariaLabel: string;
  className?: string;
}

/**
 * 테마 토큰으로 축 공통 스타일을 만듭니다.
 * @param theme 차트 토큰
 */
function getAxisStyle(theme: ChartTheme): Partial<LayoutAxis> {
  return {
    gridcolor: theme.grid,
    linecolor: theme.axisLine,
    zerolinecolor: theme.axisLine,
    tickfont: { color: theme.textSecondary, size: 11 },
    title: { font: { color: theme.textSecondary, size: 12 } },
    automargin: true,
  };
}

/**
 * 레이아웃의 모든 축(xaxis, yaxis2 등)에 공통 축 스타일을 깔고 개별 설정을 덮어씁니다.
 * @param layout 차트별 레이아웃
 * @param axisStyle 공통 축 스타일
 */
function mergeAxes(layout: Partial<Layout>, axisStyle: Partial<LayoutAxis>): Partial<Layout> {
  const merged: Record<string, unknown> = { xaxis: axisStyle, yaxis: axisStyle };
  for (const [key, value] of Object.entries(layout)) {
    merged[key] = /^[xy]axis\d*$/.test(key)
      ? { ...axisStyle, ...(value as Partial<LayoutAxis>) }
      : value;
  }
  return merged as Partial<Layout>;
}

/**
 * 테마 토큰으로 Plotly 공통 레이아웃을 만듭니다 (투명 배경, 흐린 보조 텍스트).
 * @param theme 차트 토큰
 * @param height 높이
 */
function getBaseLayout(theme: ChartTheme, height: number): Partial<Layout> {
  return {
    height,
    autosize: true,
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { family: "var(--font-geist-sans), sans-serif", color: theme.textPrimary, size: 12 },
    margin: { t: 16, r: 16, b: 48, l: 56 },
    hovermode: "closest",
    hoverlabel: {
      bgcolor: theme.hoverBackground,
      bordercolor: theme.axisLine,
      font: { color: theme.textPrimary },
    },
    legend: { orientation: "h", x: 0, y: 1.12, font: { color: theme.textSecondary } },
  };
}

/**
 * plotly.js를 동적으로 불러옵니다 (브라우저에서만 실행).
 */
async function loadPlotly() {
  const mod = await import("plotly.js-dist-min");
  return mod.default;
}

/** Plotly 공통 설정: 로고 숨김, 반응형, PNG 저장 버튼만 노출 */
const plotConfig: Partial<Config> = {
  responsive: true,
  displaylogo: false,
  modeBarButtonsToRemove: ["select2d", "lasso2d", "autoScale2d"],
  toImageButtonOptions: { format: "png", scale: 2 },
};

/**
 * Plotly 차트 래퍼
 * - plotly.js는 브라우저 전용이므로 마운트 후 동적 import (번들 분리)
 * - 라이트/다크 테마를 따라 다시 그림
 * - 컨테이너 크기가 바뀌면 리사이즈 (사이드바 접기 등)
 * @param props trace, 레이아웃, 높이, 접근성 라벨
 */
export function Plot({ data, layout, height = 360, ariaLabel, className }: PlotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    let cancelled = false;
    let observer: ResizeObserver | undefined;

    void loadPlotly().then((Plotly) => {
      if (cancelled) return;
      const theme = getChartTheme(resolvedTheme);
      const fullLayout = {
        ...getBaseLayout(theme, height),
        ...mergeAxes(layout ?? {}, getAxisStyle(theme)),
      };
      void Plotly.react(element, data, fullLayout, plotConfig);
      observer = new ResizeObserver(() => Plotly.Plots.resize(element));
      observer.observe(element);
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [data, layout, height, resolvedTheme]);

  // 언마운트 시 Plotly 내부 상태 정리
  useEffect(() => {
    const element = containerRef.current;
    return () => {
      if (element) void loadPlotly().then((Plotly) => Plotly.purge(element));
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={cn("w-full", className)}
      style={{ minHeight: height }}
    />
  );
}

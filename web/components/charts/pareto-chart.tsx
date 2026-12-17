"use client";

import type { Data, Layout } from "plotly.js-dist-min";
import { useTheme } from "next-themes";
import { useMemo } from "react";
import { horizontalReferenceLines } from "@/components/charts/chart-helpers";
import { Plot } from "@/components/charts/plot";
import type { ParetoResult } from "@/lib/api/client";
import { getChartTheme } from "@/lib/chart-theme";

/** ParetoChart 속성 */
interface ParetoChartProps {
  result: ParetoResult;
  /** 범주 이름 (예: 불량 유형) */
  categoryLabel: string;
  height?: number;
}

/**
 * 파레토 차트
 * 건수와 누적 비율은 단위가 다르므로 이중 축 대신 x축을 공유하는 위·아래 두 패널로 나눕니다.
 * - 위: 범주별 건수 막대
 * - 아래: 누적 비율 선 + 80% 기준선
 * @param props 파레토 결과와 범주 이름
 */
export function ParetoChart({ result, categoryLabel, height = 460 }: ParetoChartProps) {
  const { resolvedTheme } = useTheme();

  const { data, layout } = useMemo(() => {
    const theme = getChartTheme(resolvedTheme);
    const categories = result.items.map((item) => item.category);

    const bars: Data = {
      type: "bar",
      name: "건수",
      x: categories,
      y: result.items.map((item) => item.count),
      customdata: result.items.map((item) => [item.percent, item.cumulative_percent]),
      marker: { color: theme.series1 },
      hovertemplate:
        "%{x}<br>건수: %{y:,}<br>비율: %{customdata[0]:.1f}%<br>누적: %{customdata[1]:.1f}%<extra></extra>",
      xaxis: "x",
      yaxis: "y",
    };

    const cumulative: Data = {
      type: "scatter",
      mode: "lines+markers",
      name: "누적 비율",
      x: categories,
      y: result.items.map((item) => item.cumulative_percent),
      line: { color: theme.series1, width: 2 },
      marker: { color: theme.series1, size: 8 },
      hovertemplate: "%{x}<br>누적: %{y:.1f}%<extra></extra>",
      xaxis: "x",
      yaxis: "y2",
    };

    const reference = horizontalReferenceLines([{ name: "80%", value: 80, yref: "y2" }], theme, 0);

    const plotLayout: Partial<Layout> = {
      showlegend: false,
      bargap: 0.25,
      margin: { t: 16, r: 64, b: 64, l: 64 },
      shapes: reference.shapes,
      annotations: reference.annotations,
      xaxis: { title: { text: categoryLabel }, showgrid: false, anchor: "y2" },
      yaxis: { title: { text: "건수" }, domain: [0.42, 1], rangemode: "tozero" },
      yaxis2: { title: { text: "누적 %" }, domain: [0, 0.32], range: [0, 105], ticksuffix: "%" },
    };

    return { data: [bars, cumulative], layout: plotLayout };
  }, [result, categoryLabel, resolvedTheme]);

  const top = result.items[0];
  return (
    <Plot
      data={data}
      layout={layout}
      height={height}
      ariaLabel={`${categoryLabel} 파레토 차트. ${result.items.length}개 범주, 1위 ${top?.category ?? "없음"} ${top?.percent ?? 0}%`}
    />
  );
}

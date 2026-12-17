"use client";

import type { Data, Layout } from "plotly.js-dist-min";
import { useTheme } from "next-themes";
import { useMemo } from "react";
import { verticalReferenceLines, type ReferenceLine } from "@/components/charts/chart-helpers";
import { Plot } from "@/components/charts/plot";
import type { CapabilityResult } from "@/lib/api/client";
import { formatNumber, getChartTheme } from "@/lib/chart-theme";

/** CapabilityHistogram 속성 */
interface CapabilityHistogramProps {
  result: CapabilityResult;
  /** 측정값 이름 (x축 제목) */
  valueLabel: string;
  height?: number;
}

/**
 * 공정능력 히스토그램: 측정값 분포 막대 + 정규분포 곡선 + LSL/USL/목표 기준선
 * @param props 공정능력 결과와 측정값 이름
 */
export function CapabilityHistogram({ result, valueLabel, height = 360 }: CapabilityHistogramProps) {
  const { resolvedTheme } = useTheme();

  const { data, layout } = useMemo(() => {
    const theme = getChartTheme(resolvedTheme);

    const bars: Data = {
      type: "bar",
      name: "측정값 분포",
      x: result.histogram.map((bin) => (bin.start + bin.end) / 2),
      y: result.histogram.map((bin) => bin.count),
      width: result.histogram.map((bin) => (bin.end - bin.start) * 0.92),
      customdata: result.histogram.map((bin) => [bin.start, bin.end]),
      marker: { color: theme.series1 },
      hovertemplate: "%{customdata[0]:.3f} ~ %{customdata[1]:.3f}<br>개수: %{y}<extra></extra>",
    };

    const curve: Data = {
      type: "scatter",
      mode: "lines",
      name: "정규분포 곡선",
      x: result.normal_curve.map((point) => point.x),
      y: result.normal_curve.map((point) => point.y),
      line: { color: theme.series2, width: 2 },
      hoverinfo: "skip",
    };

    const lines: ReferenceLine[] = [];
    if (result.lsl !== null) lines.push({ name: "LSL", value: result.lsl });
    if (result.target !== null) lines.push({ name: "목표", value: result.target });
    if (result.usl !== null) lines.push({ name: "USL", value: result.usl });
    const references = verticalReferenceLines(lines, theme);

    const plotLayout: Partial<Layout> = {
      margin: { t: 48, r: 24, b: 56, l: 56 },
      shapes: references.shapes,
      annotations: references.annotations,
      legend: { orientation: "h", x: 0, y: -0.2, font: { color: theme.textSecondary } },
      xaxis: { title: { text: valueLabel }, showgrid: false },
      yaxis: { title: { text: "개수" }, rangemode: "tozero" },
    };

    return { data: [bars, curve], layout: plotLayout };
  }, [result, valueLabel, resolvedTheme]);

  return (
    <Plot
      data={data}
      layout={layout}
      height={height}
      ariaLabel={`${valueLabel} 히스토그램. 평균 ${formatNumber(result.mean)}, 표준편차 ${formatNumber(result.std_overall)}, Cpk ${formatNumber(result.cpk, 2)}`}
    />
  );
}

"use client";

import type { Data, Layout } from "plotly.js-dist-min";
import { useTheme } from "next-themes";
import { useMemo } from "react";
import { horizontalReferenceLines } from "@/components/charts/chart-helpers";
import { Plot } from "@/components/charts/plot";
import type { ControlChartData } from "@/lib/api/client";
import { formatNumber, getChartTheme } from "@/lib/chart-theme";
import { RULE_DESCRIPTIONS } from "@/lib/spc-rules";

/** ControlChart 속성 */
interface ControlChartProps {
  /** 관리도 데이터 (API 응답) */
  chart: ControlChartData;
  /** 타점 이름 (툴팁, 범례에 표시. 예: "두께", "이동범위") */
  valueLabel: string;
  /** x축 제목 */
  xTitle?: string;
  height?: number;
}

/**
 * 관리도: 타점 선 + 중심선/관리한계 기준선 + 규칙 위반 표시
 * 위반 지점은 색만이 아니라 빈 원 링 모양과 범례 라벨로도 구분합니다.
 * @param props 관리도 데이터와 라벨
 */
export function ControlChart({ chart, valueLabel, xTitle, height = 320 }: ControlChartProps) {
  const { resolvedTheme } = useTheme();

  const { data, layout } = useMemo(() => {
    const theme = getChartTheme(resolvedTheme);
    // x축은 순번으로 두고 라벨은 눈금/툴팁에 사용 (중복 라벨이 있어도 점이 겹치지 않음)
    const x = chart.labels.map((_, index) => index + 1);
    const markerSize = chart.values.length > 120 ? 5 : 8;

    const valueTrace: Data = {
      type: "scatter",
      mode: "lines+markers",
      name: valueLabel,
      x,
      y: chart.values,
      customdata: chart.labels,
      line: { color: theme.series1, width: 2 },
      marker: { color: theme.series1, size: markerSize },
      hovertemplate: `%{customdata}<br>${valueLabel}: %{y:.4f}<extra></extra>`,
      connectgaps: false,
    };

    const violationTrace: Data = {
      type: "scatter",
      mode: "markers",
      name: "규칙 위반",
      x: chart.violations.map((v) => v.index + 1),
      y: chart.violations.map((v) => chart.values[v.index] ?? null),
      customdata: chart.violations.map((v) => [
        chart.labels[v.index],
        v.rules.map((rule) => RULE_DESCRIPTIONS[rule]).join("<br>"),
      ]),
      marker: {
        symbol: "circle-open",
        size: markerSize + 8,
        color: theme.critical,
        line: { width: 2, color: theme.critical },
      },
      hovertemplate: `%{customdata[0]}<br>${valueLabel}: %{y:.4f}<br>%{customdata[1]}<extra>규칙 위반</extra>`,
    };

    const references = horizontalReferenceLines(
      [
        { name: "UCL", value: chart.ucl },
        { name: "CL", value: chart.center },
        { name: "LCL", value: chart.lcl },
      ],
      theme,
    );

    // 눈금 라벨은 최대 약 10개만 표시
    const step = Math.max(1, Math.ceil(x.length / 10));
    const tickvals = x.filter((_, index) => index % step === 0);

    const plotLayout: Partial<Layout> = {
      margin: { t: 32, r: 96, b: 56, l: 64 },
      shapes: references.shapes,
      annotations: references.annotations,
      showlegend: chart.violations.length > 0,
      xaxis: {
        title: { text: xTitle ?? "" },
        tickvals,
        ticktext: tickvals.map((value) => chart.labels[value - 1] ?? String(value)),
        showgrid: false,
      },
      yaxis: { title: { text: valueLabel } },
    };

    return {
      data: chart.violations.length > 0 ? [valueTrace, violationTrace] : [valueTrace],
      layout: plotLayout,
    };
  }, [chart, valueLabel, xTitle, resolvedTheme]);

  return (
    <Plot
      data={data}
      layout={layout}
      height={height}
      ariaLabel={`${valueLabel} 관리도. 중심선 ${formatNumber(chart.center)}, 관리상한 ${formatNumber(chart.ucl)}, 관리하한 ${formatNumber(chart.lcl)}, 규칙 위반 ${chart.violations.length}건`}
    />
  );
}

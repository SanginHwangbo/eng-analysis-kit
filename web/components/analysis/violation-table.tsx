import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ControlChartData } from "@/lib/api/client";
import { formatNumber } from "@/lib/chart-theme";
import { RULE_DESCRIPTIONS } from "@/lib/spc-rules";

/** ViolationTable 속성 */
interface ViolationTableProps {
  chart: ControlChartData;
  /** 점 라벨 열 제목 (예: 측정 시각, 로트) */
  labelTitle: string;
  valueLabel: string;
}

/**
 * 관리 규칙 위반 지점 표 (차트의 표 보기 역할)
 * @param props 관리도 데이터, 열 제목
 */
export function ViolationTable({ chart, labelTitle, valueLabel }: ViolationTableProps) {
  if (chart.violations.length === 0) {
    return <p className="text-muted-foreground text-sm">관리 규칙 위반이 없습니다.</p>;
  }
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16 text-right">순번</TableHead>
            <TableHead>{labelTitle}</TableHead>
            <TableHead className="text-right">{valueLabel}</TableHead>
            <TableHead>위반 규칙</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {chart.violations.map((violation) => (
            <TableRow key={violation.index}>
              <TableCell className="text-right tabular-nums">{violation.index + 1}</TableCell>
              <TableCell className="whitespace-nowrap">{chart.labels[violation.index]}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(chart.values[violation.index] ?? null, 4)}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {violation.rules.map((rule) => (
                    <Badge
                      key={rule}
                      variant="outline"
                      title={RULE_DESCRIPTIONS[rule]}
                      className="gap-1"
                    >
                      <AlertTriangle className="size-3 text-[#dc3c3d]" aria-hidden />
                      규칙 {rule}
                    </Badge>
                  ))}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

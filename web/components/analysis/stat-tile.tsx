import { AlertTriangle, CheckCircle2, XCircle, type LucideIcon } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** 판정 상태 (상태 색상은 항상 아이콘 + 라벨과 함께 표시) */
export type StatStatus = "good" | "warning" | "critical";

/** 상태별 아이콘과 색상 (dataviz 상태 팔레트) */
const STATUS_STYLES: Record<StatStatus, { icon: LucideIcon; className: string }> = {
  good: { icon: CheckCircle2, className: "text-[#0aac23]" },
  warning: { icon: AlertTriangle, className: "text-[#c98a00] dark:text-[#fbb315]" },
  critical: { icon: XCircle, className: "text-[#dc3c3d]" },
};

/** StatTile 속성 */
interface StatTileProps {
  label: string;
  value: string;
  /** 값 아래 보조 설명 */
  hint?: string;
  /** 판정 결과 (아이콘 + 라벨로 표시) */
  status?: { level: StatStatus; label: string };
}

/**
 * 핵심 수치 하나를 크게 보여주는 카드
 * @param props 라벨, 값, 보조 설명, 판정
 */
export function StatTile({ label, value, hint, status }: StatTileProps) {
  const statusStyle = status ? STATUS_STYLES[status.level] : null;
  const StatusIcon = statusStyle?.icon;

  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
        {status && StatusIcon ? (
          <p className={cn("flex items-center gap-1 text-xs font-medium", statusStyle.className)}>
            <StatusIcon className="size-3.5" aria-hidden />
            {status.label}
          </p>
        ) : null}
        {hint ? <CardDescription className="text-xs">{hint}</CardDescription> : null}
      </CardHeader>
    </Card>
  );
}

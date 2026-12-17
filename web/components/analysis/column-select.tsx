"use client";

import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ColumnInfo, ColumnKind } from "@/lib/api/client";

/** 컬럼 종류 한글 표기 */
export const COLUMN_KIND_LABELS: Record<ColumnKind, string> = {
  numeric: "숫자",
  datetime: "날짜",
  categorical: "범주",
};

/** ColumnSelect 속성 */
interface ColumnSelectProps {
  id: string;
  /** 데이터셋의 전체 컬럼 */
  columns: ColumnInfo[];
  /** 고를 수 있는 컬럼 종류 (없으면 전체) */
  kinds?: ColumnKind[];
  value: string | null;
  onChange: (value: string | null) => void;
  /** 지정하면 "선택 안 함" 항목을 이 라벨로 추가 */
  noneLabel?: string;
  placeholder?: string;
  invalid?: boolean;
}

/**
 * 데이터셋 컬럼 선택기. 컬럼 종류로 후보를 거르고, 각 항목에 종류 배지를 붙입니다.
 * @param props 컬럼 목록, 허용 종류, 값, 변경 핸들러
 */
export function ColumnSelect({
  id,
  columns,
  kinds,
  value,
  onChange,
  noneLabel,
  placeholder = "컬럼을 선택하세요",
  invalid,
}: ColumnSelectProps) {
  const candidates = kinds ? columns.filter((column) => kinds.includes(column.kind)) : columns;
  const items: { value: string | null; label: string }[] = [
    ...(noneLabel ? [{ value: null, label: noneLabel }] : []),
    ...candidates.map((column) => ({ value: column.name, label: column.name })),
  ];

  return (
    <Select items={items} value={value} onValueChange={(next) => onChange(next)}>
      <SelectTrigger id={id} aria-invalid={invalid} className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {noneLabel ? <SelectItem value={null}>{noneLabel}</SelectItem> : null}
        {candidates.map((column) => (
          <SelectItem key={column.name} value={column.name}>
            <span className="truncate">{column.name}</span>
            <Badge variant="outline" className="ml-auto">
              {COLUMN_KIND_LABELS[column.kind]}
            </Badge>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

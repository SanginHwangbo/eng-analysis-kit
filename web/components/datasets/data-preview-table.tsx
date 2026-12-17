"use client";

import { tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { COLUMN_KIND_LABELS } from "@/components/analysis/column-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DatasetInfo, DatasetRows } from "@/lib/api/client";
import { useDatasetRows } from "@/lib/api/queries";
import { cn } from "@/lib/utils";

/** 한 페이지 행 수 */
const PAGE_SIZE = 25;

/** 표의 한 행 (API의 배열 행) */
type RowValues = DatasetRows["rows"][number];

/** 이 표가 쓰는 TanStack Table 기능 (페이지는 서버에서 처리하므로 기본 기능만) */
const features = tableFeatures({});

/**
 * 셀 값을 표시용 문자열로 바꿉니다.
 * @param value 셀 값
 */
function formatCell(value: RowValues[number]): string {
  if (value === null) return "";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toFixed(4);
  return String(value);
}

/**
 * 데이터셋 원시 데이터 미리보기 (서버 페이지네이션)
 * @param props 데이터셋 정보
 */
export function DataPreviewTable({ dataset }: { dataset: DatasetInfo }) {
  const [page, setPage] = useState(0);
  const rowsQuery = useDatasetRows(dataset.id, PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(dataset.row_count / PAGE_SIZE));

  const columns = useMemo<ColumnDef<typeof features, RowValues>[]>(
    () =>
      dataset.columns.map((column, index) => ({
        id: column.name,
        accessorFn: (row) => row[index],
        header: () => (
          <span className="flex items-center gap-1.5">
            {column.name}
            <Badge variant="outline" className="font-normal">
              {COLUMN_KIND_LABELS[column.kind]}
            </Badge>
          </span>
        ),
        cell: (info) => formatCell(info.getValue<RowValues[number]>()),
      })),
    [dataset.columns],
  );

  const data = useMemo(() => rowsQuery.data?.rows ?? [], [rowsQuery.data]);
  const table = useTable({ features, columns, data });
  const numericColumns = new Set(
    dataset.columns.filter((column) => column.kind === "numeric").map((column) => column.name),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>데이터 미리보기</CardTitle>
        <CardDescription>
          {dataset.name} · 전체 {dataset.row_count.toLocaleString("ko-KR")}행
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rowsQuery.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className={cn("rounded-lg border", rowsQuery.isPlaceholderData && "opacity-60")}>
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    <TableHead className="text-muted-foreground w-12 text-right">#</TableHead>
                    {group.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className={cn(numericColumns.has(header.id) && "text-right")}
                      >
                        <table.FlexRender header={header} />
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row, rowIndex) => (
                  <TableRow key={row.id}>
                    <TableCell className="text-muted-foreground text-right tabular-nums">
                      {page * PAGE_SIZE + rowIndex + 1}
                    </TableCell>
                    {row.getAllCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "whitespace-nowrap",
                          numericColumns.has(cell.column.id) && "text-right tabular-nums",
                        )}
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground tabular-nums">
            {page + 1} / {totalPages} 페이지
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage((current) => current - 1)}
            disabled={page === 0}
            aria-label="이전 페이지"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage((current) => current + 1)}
            disabled={page + 1 >= totalPages}
            aria-label="다음 페이지"
          >
            <ChevronRight />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

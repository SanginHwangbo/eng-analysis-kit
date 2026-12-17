"use client";

import Link from "next/link";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSelectedDataset } from "@/hooks/use-selected-dataset";

/**
 * 분석할 데이터셋 선택기
 * 선택 값은 Zustand 스토어에 저장되어 다른 분석 화면에서도 그대로 유지됩니다.
 */
export function DatasetPicker() {
  const { datasets, dataset, selectDataset, datasetsQuery } = useSelectedDataset();

  if (datasetsQuery.isPending) return <Skeleton className="h-14 w-full" />;

  if (datasets.length === 0) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-dashed p-4 text-sm">
        <p className="text-muted-foreground">
          {datasetsQuery.isError
            ? "분석 API에 연결할 수 없습니다. API 서버가 실행 중인지 확인해 주세요."
            : "업로드한 데이터셋이 없습니다."}
        </p>
        <Link href="/datasets" className={buttonVariants({ size: "sm", variant: "outline" })}>
          데이터셋 업로드하러 가기
        </Link>
      </div>
    );
  }

  const items = datasets.map((item) => ({ value: item.id, label: item.name }));

  return (
    <Field>
      <FieldLabel htmlFor="dataset-picker">데이터셋</FieldLabel>
      <Select
        items={items}
        value={dataset?.id ?? null}
        onValueChange={(value) => selectDataset(value)}
      >
        <SelectTrigger id="dataset-picker" className="w-full">
          <SelectValue placeholder="데이터셋을 선택하세요" />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {dataset ? (
        <FieldDescription>
          {dataset.row_count.toLocaleString("ko-KR")}행 · {dataset.columns.length}개 컬럼
        </FieldDescription>
      ) : null}
    </Field>
  );
}

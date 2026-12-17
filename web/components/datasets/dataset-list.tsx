"use client";

import { Database, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSelectedDataset } from "@/hooks/use-selected-dataset";
import { useDeleteDataset } from "@/lib/api/queries";
import { cn } from "@/lib/utils";

/** 업로드 시각을 짧게 표시 */
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "short",
  timeStyle: "short",
});

/**
 * 업로드된 데이터셋 목록. 항목을 누르면 선택되고, 휴지통 버튼으로 삭제합니다.
 */
export function DatasetList() {
  const { datasets, dataset: selected, selectDataset, datasetsQuery } = useSelectedDataset();
  const deleteDataset = useDeleteDataset();

  /**
   * 데이터셋을 삭제하고, 선택 중이었다면 선택을 해제합니다.
   * @param id 데이터셋 ID
   * @param name 데이터셋 이름 (알림용)
   */
  async function handleDelete(id: string, name: string) {
    try {
      await deleteDataset.mutateAsync(id);
      if (selected?.id === id) selectDataset(null);
      toast.success(`${name} 데이터셋을 삭제했습니다.`);
    } catch (error) {
      toast.error("삭제 실패", { description: (error as Error).message });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>데이터셋 목록</CardTitle>
        <CardDescription>선택한 데이터셋은 모든 분석 화면에서 함께 쓰입니다.</CardDescription>
      </CardHeader>
      <CardContent>
        {datasetsQuery.isPending ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : datasetsQuery.isError ? (
          <EmptyState
            icon={Database}
            title="API에 연결할 수 없습니다"
            description="api 폴더에서 uvicorn app.main:app --reload 로 서버를 실행했는지 확인해 주세요."
          />
        ) : datasets.length === 0 ? (
          <EmptyState
            icon={Database}
            title="아직 데이터셋이 없습니다"
            description="sample-data/sample_process.csv 파일로 먼저 시험해 보세요."
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {datasets.map((item) => {
              const isSelected = item.id === selected?.id;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border p-1 pr-2",
                    isSelected && "border-primary bg-muted/50",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => selectDataset(item.id)}
                    aria-pressed={isSelected}
                    className="hover:bg-muted/60 flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left"
                  >
                    <span className="flex w-full items-center gap-2">
                      <span className="truncate font-medium">{item.name}</span>
                      {isSelected ? <Badge>선택됨</Badge> : null}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {item.file_name} · {item.row_count.toLocaleString("ko-KR")}행 ·{" "}
                      {item.columns.length}개 컬럼 · {dateFormatter.format(new Date(item.created_at))}
                    </span>
                  </button>
                  <ConfirmDialog
                    trigger={
                      <Button variant="ghost" size="icon" aria-label={`${item.name} 삭제`}>
                        <Trash2 />
                      </Button>
                    }
                    title="데이터셋을 삭제할까요?"
                    description={`${item.name} 데이터셋과 저장된 데이터가 모두 삭제됩니다. 되돌릴 수 없습니다.`}
                    confirmLabel="삭제"
                    destructive
                    onConfirm={() => void handleDelete(item.id, item.name)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

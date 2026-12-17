import { AlertCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

/** QueryState 속성 */
interface QueryStateProps<T> {
  /** React Query 결과 일부 */
  query: { data: T | undefined; isFetching: boolean; error: Error | null };
  /** 아직 실행 전일 때 보여줄 안내 */
  idle: { icon: LucideIcon; title: string; description: string };
  /** 성공 시 렌더링 */
  children: (data: T) => ReactNode;
}

/**
 * 분석 쿼리의 상태(실행 전 / 로딩 / 오류 / 결과)에 맞는 화면을 그립니다.
 * @param props 쿼리, 실행 전 안내, 결과 렌더 함수
 */
export function QueryState<T>({ query, idle, children }: QueryStateProps<T>) {
  if (query.error) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>분석에 실패했습니다</AlertTitle>
        <AlertDescription className="whitespace-pre-line">{query.error.message}</AlertDescription>
      </Alert>
    );
  }
  if (query.isFetching && query.data === undefined) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="분석 중">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }
  if (query.data === undefined) {
    return <EmptyState icon={idle.icon} title={idle.title} description={idle.description} />;
  }
  return <>{children(query.data)}</>;
}

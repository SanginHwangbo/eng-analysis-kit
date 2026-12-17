import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/** 라우트 로딩 중 보여주는 스켈레톤 화면 */
export default function Loading() {
  return (
    <Container className="flex flex-col gap-6 py-12">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-full max-w-xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-64 w-full" />
    </Container>
  );
}

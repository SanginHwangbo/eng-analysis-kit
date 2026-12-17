import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** EmptyState 속성 */
interface EmptyStateProps {
  /** 빈 상태를 나타내는 아이콘 */
  icon: LucideIcon;
  /** 안내 제목 */
  title: string;
  /** 안내 설명 */
  description?: string;
  /** 다음 행동을 유도하는 버튼 등 */
  children?: ReactNode;
}

/**
 * 데이터가 없거나 결과가 없을 때 보여주는 안내 블록
 * @param props 아이콘, 제목, 설명, 액션
 */
export function EmptyState({ icon: Icon, title, description, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
      <span className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
        <Icon className="size-6" />
      </span>
      <h3 className="font-semibold">{title}</h3>
      {description ? <p className="text-muted-foreground max-w-sm text-sm">{description}</p> : null}
      {children ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}

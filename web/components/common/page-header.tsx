import type { ReactNode } from "react";

/** PageHeader 속성 */
interface PageHeaderProps {
  /** 페이지 제목 */
  title: string;
  /** 제목 아래 설명 */
  description?: string;
  /** 우측 액션 영역 (버튼 등) */
  children?: ReactNode;
}

/**
 * 페이지 상단 제목 영역. 모바일에서는 세로로, 데스크톱에서는 가로로 배치됩니다.
 * @param props 제목, 설명, 액션
 */
export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description ? (
          <p className="text-muted-foreground max-w-2xl text-sm sm:text-base">{description}</p>
        ) : null}
      </div>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  );
}

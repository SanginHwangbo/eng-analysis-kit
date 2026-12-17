import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Container 속성 */
interface ContainerProps {
  /** 추가 클래스 */
  className?: string;
  /** 내용 */
  children: ReactNode;
}

/**
 * 최대 폭과 좌우 여백을 맞추는 공통 컨테이너
 * @param props 추가 클래스와 내용
 */
export function Container({ className, children }: ContainerProps) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>
  );
}

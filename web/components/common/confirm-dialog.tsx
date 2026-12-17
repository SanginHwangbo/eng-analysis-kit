"use client";

import type { ReactElement } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";

/** ConfirmDialog 속성 */
interface ConfirmDialogProps {
  /** 다이얼로그를 여는 요소 (버튼 등) */
  trigger: ReactElement;
  /** 확인 질문 제목 */
  title: string;
  /** 확인 질문 설명 */
  description: string;
  /** 확인 버튼 라벨 */
  confirmLabel?: string;
  /** 확인 시 실행할 동작 */
  onConfirm: () => void;
  /** 파괴적인 동작(삭제 등)이면 true */
  destructive?: boolean;
}

/**
 * 확인이 필요한 동작 앞에 띄우는 확인 다이얼로그
 * @param props 트리거, 문구, 확인 동작
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "확인",
  onConfirm,
  destructive = false,
}: ConfirmDialogProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({
              variant: destructive ? "destructive" : "default",
            })}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

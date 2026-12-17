"use client";

import { AlertTriangleIcon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

/** 라우트 세그먼트 오류 경계 props */
interface ErrorPageProps {
  /** 발생한 오류 (digest는 서버 로그와 매칭용) */
  error: Error & { digest?: string };
  /** 해당 세그먼트를 다시 렌더링 */
  reset: () => void;
}

/**
 * 페이지 렌더링 중 발생한 오류를 보여주고 다시 시도할 수 있게 합니다.
 * @param props 오류 객체와 재시도 함수
 */
export default function ErrorPage({ reset }: Readonly<ErrorPageProps>) {
  return (
    <Container className="flex min-h-[70vh] items-center justify-center py-16">
      <EmptyState
        icon={AlertTriangleIcon}
        title="문제가 발생했습니다"
        description="잠시 후 다시 시도해 주세요. 문제가 계속되면 관리자에게 알려 주세요."
      >
        <Button onClick={() => reset()}>다시 시도</Button>
      </EmptyState>
    </Container>
  );
}

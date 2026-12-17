import Link from "next/link";
import { FileQuestionIcon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Container } from "@/components/layout/container";
import { buttonVariants } from "@/components/ui/button";

/** 전역 404 페이지 */
export default function NotFound() {
  return (
    <Container className="flex min-h-[70vh] items-center justify-center py-16">
      <EmptyState
        icon={FileQuestionIcon}
        title="페이지를 찾을 수 없습니다"
        description="주소가 바뀌었거나 삭제된 페이지일 수 있습니다."
      >
        {/* 링크는 Base UI Button(render) 대신 buttonVariants로 버튼 스타일만 적용 */}
        <Link href="/" className={buttonVariants()}>
          홈으로 돌아가기
        </Link>
      </EmptyState>
    </Container>
  );
}

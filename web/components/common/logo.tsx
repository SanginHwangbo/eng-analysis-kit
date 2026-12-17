import Link from "next/link";
import { Activity } from "lucide-react";
import { siteConfig } from "@/config/site";

/** 사이트 로고 (아이콘 + 사이트 이름), 클릭 시 홈으로 이동 */
export function Logo() {
  return (
    // 접힘 모드에서 텍스트가 숨겨져도 스크린리더가 읽을 수 있도록 aria-label 지정
    <Link href="/" aria-label={siteConfig.name} className="flex items-center gap-2 font-semibold">
      <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-md">
        <Activity className="size-4" />
      </span>
      {/* 사이드바 아이콘(접힘) 모드에서는 이름을 숨겨 토글 버튼을 가리지 않도록 함 */}
      <span className="truncate group-data-[collapsible=icon]:hidden">{siteConfig.name}</span>
    </Link>
  );
}

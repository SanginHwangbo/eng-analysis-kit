"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { siteConfig } from "@/config/site";

/** 브레드크럼 한 단계 */
interface BreadcrumbEntry {
  title: string;
  /** 없으면 링크 없이 텍스트로 표시 (마지막 항목 등) */
  href?: string;
}

/**
 * 현재 경로에 맞는 브레드크럼 항목을 만듭니다.
 * @param pathname 현재 경로
 */
function getBreadcrumbs(pathname: string): BreadcrumbEntry[] {
  const [home, ...rest] = siteConfig.nav;
  const current = rest.find((item) => pathname.startsWith(item.href));
  return current ? [{ title: home.title, href: home.href }, { title: current.title }] : [home];
}

/**
 * 대시보드 상단 바: 사이드바 토글 버튼과 현재 경로의 브레드크럼
 */
export function AppHeader() {
  const items = getBreadcrumbs(usePathname());

  return (
    <header className="flex h-14 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <Fragment key={`${item.title}-${index}`}>
                <BreadcrumbItem>
                  {isLast || !item.href ? (
                    <BreadcrumbPage>{item.title}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink render={<Link href={item.href} />}>{item.title}</BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {isLast ? null : <BreadcrumbSeparator />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  );
}

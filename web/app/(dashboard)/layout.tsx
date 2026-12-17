import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

/**
 * 대시보드 레이아웃: 사이드바 + 상단 바 + 본문
 * SidebarProvider는 쿠키를 읽지 않으므로 cacheComponents와 충돌하지 않습니다.
 * @param props children 라우트 콘텐츠
 */
export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        {/* SidebarInset이 이미 <main>이므로 내부는 div로 두어 main 중첩을 피함 */}
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

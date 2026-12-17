import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** AnalysisLayout 속성 */
interface AnalysisLayoutProps {
  /** 분석 설정 폼 */
  settings: ReactNode;
  /** 분석 결과 */
  children: ReactNode;
}

/**
 * 분석 화면 공통 배치: 모바일은 설정 → 결과 세로 배치, 데스크톱은 왼쪽 설정 패널 + 오른쪽 결과
 * @param props 설정 폼과 결과
 */
export function AnalysisLayout({ settings, children }: AnalysisLayoutProps) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <Card className="lg:sticky lg:top-4">
        <CardHeader>
          <CardTitle>분석 설정</CardTitle>
          <CardDescription>데이터셋과 컬럼을 고른 뒤 실행하세요.</CardDescription>
        </CardHeader>
        <CardContent>{settings}</CardContent>
      </Card>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </div>
  );
}

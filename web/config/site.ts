import {
  BarChart3,
  Database,
  Gauge,
  LayoutDashboard,
  LineChart,
  type LucideIcon,
} from "lucide-react";

/** 내비게이션 메뉴 항목 */
export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  /** 개요 화면 카드에 표시할 설명 */
  description: string;
}

/** 사이트 전역 설정 (이름, 설명, 메뉴) */
export interface SiteConfig {
  name: string;
  description: string;
  nav: NavItem[];
}

/** 사이트 전역 설정 값. 메뉴를 추가하려면 nav에 항목을 넣고 같은 경로의 페이지를 만듭니다. */
export const siteConfig: SiteConfig = {
  name: "Eng Analysis Kit",
  description: "불량 분석과 통계적 공정 관리(SPC)를 위한 엔지니어링 분석 스타터킷",
  nav: [
    {
      title: "개요",
      href: "/",
      icon: LayoutDashboard,
      description: "데이터셋 현황과 분석 모듈 바로가기",
    },
    {
      title: "데이터셋",
      href: "/datasets",
      icon: Database,
      description: "CSV/Excel 업로드, 컬럼 타입 확인, 원시 데이터 미리보기",
    },
    {
      title: "파레토 분석",
      href: "/pareto",
      icon: BarChart3,
      description: "불량 유형별 건수와 누적 비율로 핵심 불량 찾기",
    },
    {
      title: "SPC 관리도",
      href: "/spc",
      icon: LineChart,
      description: "I-MR, X̄-R 관리도와 Western Electric 규칙 위반 탐지",
    },
    {
      title: "공정능력",
      href: "/capability",
      icon: Gauge,
      description: "Cp, Cpk, Pp, Ppk, 예상 PPM, 정규성 검정",
    },
  ],
};

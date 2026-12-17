"use client";

import type { ComponentProps } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * 테마 프로바이더 래퍼
 * html의 class(.dark)로 테마를 표시하고, 시스템 설정을 기본값으로 사용합니다.
 * @param props next-themes ThemeProvider에 전달할 속성
 */
export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}

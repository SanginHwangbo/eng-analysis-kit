"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/**
 * React Query 프로바이더
 * 분석 결과는 같은 입력이면 같으므로 5분간 신선한 데이터로 취급하고, 실패 시 1번만 재시도합니다.
 * @param props children
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  // 렌더링마다 새 클라이언트가 생기지 않도록 state로 고정
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 5 * 60 * 1000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

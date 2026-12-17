"use client";

import { useEffect } from "react";
import { useDatasetStore } from "@/stores/dataset-store";

/**
 * localStorage에 저장된 Zustand 상태를 마운트 후에 복원합니다.
 * (서버 렌더링과 첫 클라이언트 렌더링을 같게 유지해 hydration 오류를 막음)
 */
export function StoreHydrator() {
  useEffect(() => {
    void useDatasetStore.persist.rehydrate();
  }, []);
  return null;
}

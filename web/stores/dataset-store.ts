import { create } from "zustand";
import { persist } from "zustand/middleware";

/** 현재 선택한 데이터셋 상태 */
interface DatasetState {
  /** 분석 화면들이 공유하는 선택 데이터셋 ID */
  selectedDatasetId: string | null;
  /** 선택 데이터셋을 바꿉니다 (null이면 선택 해제) */
  selectDataset: (datasetId: string | null) => void;
}

/**
 * 선택한 데이터셋을 화면 간에 공유하고, 새로고침 후에도 유지하는 스토어
 * (localStorage 키: eng-analysis-dataset)
 */
export const useDatasetStore = create<DatasetState>()(
  persist(
    (set) => ({
      selectedDatasetId: null,
      selectDataset: (datasetId) => set({ selectedDatasetId: datasetId }),
    }),
    {
      name: "eng-analysis-dataset",
      // 서버 렌더링 결과와 어긋나지 않도록 마운트 후 StoreHydrator에서 복원
      skipHydration: true,
    },
  ),
);

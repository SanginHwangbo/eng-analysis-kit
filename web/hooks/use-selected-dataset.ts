"use client";

import { useDatasets } from "@/lib/api/queries";
import { useDatasetStore } from "@/stores/dataset-store";

/**
 * 현재 선택한 데이터셋 정보를 반환합니다.
 * 저장된 ID가 목록에 없으면(삭제됨 등) 선택이 없는 것으로 취급합니다.
 */
export function useSelectedDataset() {
  const datasetsQuery = useDatasets();
  const selectedDatasetId = useDatasetStore((state) => state.selectedDatasetId);
  const selectDataset = useDatasetStore((state) => state.selectDataset);

  const datasets = datasetsQuery.data ?? [];
  const dataset = datasets.find((item) => item.id === selectedDatasetId) ?? null;

  return { datasets, dataset, selectDataset, datasetsQuery };
}

"use client";

import {
  keepPreviousData,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  apiClient,
  type CapabilityRequest,
  type ImrRequest,
  type ParetoRequest,
  uploadDataset,
  unwrap,
  type XbarRRequest,
} from "@/lib/api/client";

/** React Query 캐시 키 모음 (무효화할 때 같은 키를 쓰기 위함) */
export const queryKeys = {
  datasets: ["datasets"] as const,
  dataset: (id: string) => ["datasets", id] as const,
  rows: (id: string, limit: number, offset: number) =>
    ["datasets", id, "rows", { limit, offset }] as const,
  analysis: (kind: string, params: object) => ["analysis", kind, params] as const,
};

/** 데이터셋 목록 */
export function useDatasets() {
  return useQuery({
    queryKey: queryKeys.datasets,
    queryFn: async () => unwrap(await apiClient.GET("/datasets")),
  });
}

/**
 * 데이터셋 원시 행 (페이지 단위)
 * @param datasetId 데이터셋 ID (없으면 요청하지 않음)
 * @param limit 페이지 크기
 * @param offset 시작 위치
 */
export function useDatasetRows(datasetId: string | null, limit: number, offset: number) {
  return useQuery({
    queryKey: queryKeys.rows(datasetId ?? "", limit, offset),
    queryFn: async () =>
      unwrap(
        await apiClient.GET("/datasets/{dataset_id}/rows", {
          params: { path: { dataset_id: datasetId ?? "" }, query: { limit, offset } },
        }),
      ),
    enabled: datasetId !== null,
    // 페이지를 넘길 때 이전 페이지를 유지해 깜빡임 방지
    placeholderData: keepPreviousData,
  });
}

/** 데이터셋 업로드 (성공 시 목록 갱신) */
export function useUploadDataset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, name }: { file: File; name?: string }) => uploadDataset(file, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.datasets }),
  });
}

/** 데이터셋 삭제 (성공 시 목록 갱신) */
export function useDeleteDataset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (datasetId: string) => {
      const result = await apiClient.DELETE("/datasets/{dataset_id}", {
        params: { path: { dataset_id: datasetId } },
      });
      if (!result.response.ok) unwrap(result);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.datasets }),
  });
}

/**
 * 파레토 분석. 요청 값이 null이면 실행하지 않습니다 (폼 제출 후 실행).
 * @param request 분석 요청
 */
export function useParetoAnalysis(request: ParetoRequest | null) {
  return useQuery({
    queryKey: queryKeys.analysis("pareto", request ?? {}),
    // 요청이 없으면 skipToken으로 실행을 건너뜀
    queryFn: request
      ? async () => unwrap(await apiClient.POST("/analysis/pareto", { body: request }))
      : skipToken,
  });
}

/**
 * I-MR 관리도
 * @param request 분석 요청 (null이면 실행하지 않음)
 */
export function useImrAnalysis(request: ImrRequest | null) {
  return useQuery({
    queryKey: queryKeys.analysis("imr", request ?? {}),
    // 요청이 없으면 skipToken으로 실행을 건너뜀
    queryFn: request
      ? async () => unwrap(await apiClient.POST("/analysis/spc/imr", { body: request }))
      : skipToken,
  });
}

/**
 * X̄-R 관리도
 * @param request 분석 요청 (null이면 실행하지 않음)
 */
export function useXbarRAnalysis(request: XbarRRequest | null) {
  return useQuery({
    queryKey: queryKeys.analysis("xbar-r", request ?? {}),
    // 요청이 없으면 skipToken으로 실행을 건너뜀
    queryFn: request
      ? async () => unwrap(await apiClient.POST("/analysis/spc/xbar-r", { body: request }))
      : skipToken,
  });
}

/**
 * 공정능력 분석
 * @param request 분석 요청 (null이면 실행하지 않음)
 */
export function useCapabilityAnalysis(request: CapabilityRequest | null) {
  return useQuery({
    queryKey: queryKeys.analysis("capability", request ?? {}),
    // 요청이 없으면 skipToken으로 실행을 건너뜀
    queryFn: request
      ? async () => unwrap(await apiClient.POST("/analysis/capability", { body: request }))
      : skipToken,
  });
}

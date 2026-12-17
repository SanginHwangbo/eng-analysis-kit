import createClient from "openapi-fetch";
import { env } from "@/env";
import type { components, paths } from "@/lib/api/schema";

/** 분석 API 스키마 타입 단축 별칭 */
type Schemas = components["schemas"];

export type DatasetInfo = Schemas["DatasetInfo"];
export type ColumnInfo = Schemas["ColumnInfo"];
export type ColumnKind = ColumnInfo["kind"];
export type DatasetRows = Schemas["DatasetRows"];
export type ParetoRequest = Schemas["ParetoRequest"];
export type ParetoResult = Schemas["ParetoResult"];
export type ImrRequest = Schemas["ImrRequest"];
export type ImrResult = Schemas["ImrResult"];
export type XbarRRequest = Schemas["XbarRRequest"];
export type XbarRResult = Schemas["XbarRResult"];
export type ControlChartData = Schemas["ControlChart"];
export type CapabilityRequest = Schemas["CapabilityRequest"];
export type CapabilityResult = Schemas["CapabilityResult"];

/** OpenAPI 스키마로 타입이 지정된 API 클라이언트 (`npm run gen:api`로 스키마 갱신) */
export const apiClient = createClient<paths>({ baseUrl: env.NEXT_PUBLIC_API_URL });

/** API 오류 (서버가 준 detail 메시지를 그대로 담음) */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** FastAPI 오류 응답 본문 형태 (일반 오류는 문자열, 검증 오류는 배열) */
interface ErrorBody {
  detail?: string | { msg: string }[];
}

/**
 * 오류 응답 본문에서 사람이 읽을 메시지를 뽑습니다.
 * @param error 응답 본문
 * @param status HTTP 상태 코드
 */
function getErrorMessage(error: unknown, status: number): string {
  const detail = (error as ErrorBody | undefined)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    // Pydantic 검증 오류는 "Value error, " 접두어를 떼고 보여줌
    return detail.map((item) => item.msg.replace(/^Value error, /, "")).join("\n");
  }
  return `요청에 실패했습니다 (HTTP ${status}).`;
}

/**
 * openapi-fetch 결과에서 데이터를 꺼내고, 실패하면 ApiError를 던집니다.
 * @param result openapi-fetch 호출 결과
 */
export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.error !== undefined || result.data === undefined) {
    throw new ApiError(getErrorMessage(result.error, result.response.status), result.response.status);
  }
  return result.data;
}

/**
 * 파일을 업로드해 데이터셋을 만듭니다.
 * 생성된 스키마는 binary 파일을 string으로 표현하므로, 업로드만 FormData로 직접 보냅니다.
 * @param file CSV 또는 Excel 파일
 * @param name 데이터셋 이름 (선택)
 */
export async function uploadDataset(file: File, name?: string): Promise<DatasetInfo> {
  const formData = new FormData();
  formData.append("file", file);
  if (name) formData.append("name", name);

  const response = await fetch(`${env.NEXT_PUBLIC_API_URL}/datasets`, {
    method: "POST",
    body: formData,
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new ApiError(getErrorMessage(body, response.status), response.status);
  }
  return body as DatasetInfo;
}

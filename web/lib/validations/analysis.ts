import { z } from "zod";

/** 업로드 허용 확장자 */
export const UPLOAD_EXTENSIONS = [".csv", ".xlsx", ".xls"] as const;
/** 업로드 최대 크기 (API의 ENG_MAX_UPLOAD_MB 기본값과 맞춤) */
export const MAX_UPLOAD_MB = 50;

/** 필수 컬럼 선택 (Select의 null을 "선택 안 함"으로 처리) */
const requiredColumn = (message: string) =>
  z
    .string()
    .nullable()
    .refine((value) => value !== null && value.length > 0, { message });

/** 데이터셋 업로드 폼 */
export const uploadSchema = z.object({
  file: z
    .instanceof(File, { message: "파일을 선택해 주세요." })
    .refine(
      (file) => UPLOAD_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext)),
      "CSV 또는 Excel(.xlsx, .xls) 파일만 올릴 수 있습니다.",
    )
    .refine(
      (file) => file.size <= MAX_UPLOAD_MB * 1024 * 1024,
      `파일 크기는 ${MAX_UPLOAD_MB}MB 이하여야 합니다.`,
    ),
  name: z.string().trim().max(80, "이름은 80자 이하로 입력해 주세요."),
});
export type UploadFormValues = z.input<typeof uploadSchema>;

/** 파레토 분석 폼 */
export const paretoSchema = z.object({
  categoryColumn: requiredColumn("범주 컬럼을 선택해 주세요."),
  countColumn: z.string().nullable(),
  topN: z.number().int().min(1).max(50).nullable(),
});
export type ParetoFormValues = z.infer<typeof paretoSchema>;

/** SPC 관리도 폼 (I-MR이면 부분군 컬럼 불필요) */
export const spcSchema = z
  .object({
    chartType: z.enum(["imr", "xbar-r"]),
    valueColumn: requiredColumn("측정값 컬럼을 선택해 주세요."),
    subgroupColumn: z.string().nullable(),
    orderColumn: z.string().nullable(),
  })
  .refine((values) => values.chartType === "imr" || values.subgroupColumn !== null, {
    message: "X̄-R 관리도는 부분군 컬럼이 필요합니다.",
    path: ["subgroupColumn"],
  });
export type SpcFormValues = z.infer<typeof spcSchema>;

/** 숫자 입력 문자열 (빈 값 허용) */
const optionalNumberText = z
  .string()
  .trim()
  .refine((value) => value === "" || Number.isFinite(Number(value)), "숫자를 입력해 주세요.");

/**
 * 숫자 입력 문자열을 숫자로 바꿉니다 (빈 값은 null).
 * @param value 입력 문자열
 */
export function parseOptionalNumber(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

/** 공정능력 분석 폼 */
export const capabilitySchema = z
  .object({
    valueColumn: requiredColumn("측정값 컬럼을 선택해 주세요."),
    lsl: optionalNumberText,
    usl: optionalNumberText,
    target: optionalNumberText,
  })
  .refine((values) => values.lsl !== "" || values.usl !== "", {
    message: "LSL과 USL 중 하나 이상을 입력해 주세요.",
    path: ["usl"],
  })
  .refine(
    (values) =>
      values.lsl === "" || values.usl === "" || Number(values.lsl) < Number(values.usl),
    { message: "USL은 LSL보다 커야 합니다.", path: ["usl"] },
  );
export type CapabilityFormValues = z.infer<typeof capabilitySchema>;

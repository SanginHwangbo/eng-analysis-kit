"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FileUp, Upload } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useUploadDataset } from "@/lib/api/queries";
import { cn } from "@/lib/utils";
import {
  MAX_UPLOAD_MB,
  UPLOAD_EXTENSIONS,
  uploadSchema,
  type UploadFormValues,
} from "@/lib/validations/analysis";
import { useDatasetStore } from "@/stores/dataset-store";

/**
 * 데이터셋 업로드 카드: 파일 끌어다 놓기 또는 선택 → 이름 입력 → 업로드
 * 업로드가 끝나면 새 데이터셋을 바로 선택 상태로 만듭니다.
 */
export function UploadCard() {
  // 업로드 후 파일 입력을 비우기 위해 key를 바꿔 새로 마운트
  const [inputKey, setInputKey] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const upload = useUploadDataset();
  const selectDataset = useDatasetStore((state) => state.selectDataset);

  const form = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: { file: undefined, name: "" },
  });

  /**
   * 검증된 파일을 업로드합니다.
   * @param values 폼 값
   */
  async function onSubmit(values: UploadFormValues) {
    try {
      const dataset = await upload.mutateAsync({ file: values.file, name: values.name });
      selectDataset(dataset.id);
      toast.success("업로드 완료", {
        description: `${dataset.name}: ${dataset.row_count.toLocaleString("ko-KR")}행, ${dataset.columns.length}개 컬럼`,
      });
      form.reset({ file: undefined, name: "" });
      setInputKey((key) => key + 1);
    } catch (error) {
      toast.error("업로드 실패", { description: (error as Error).message });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>데이터 업로드</CardTitle>
        <CardDescription>
          CSV, Excel 파일을 올리면 컬럼 타입(숫자/날짜/범주)을 자동으로 인식합니다. CSV는 UTF-8과
          CP949(EUC-KR)를 모두 지원합니다.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="file"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="upload-file">파일</FieldLabel>
                  <label
                    htmlFor="upload-file"
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setIsDragging(false);
                      const dropped = event.dataTransfer.files[0];
                      if (dropped) field.onChange(dropped);
                    }}
                    className={cn(
                      "hover:bg-muted/50 flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center transition-colors",
                      isDragging && "border-primary bg-muted/50",
                      fieldState.invalid && "border-destructive",
                    )}
                  >
                    <FileUp className="text-muted-foreground size-8" aria-hidden />
                    <span className="text-sm font-medium">
                      {field.value ? field.value.name : "파일을 끌어다 놓거나 클릭해서 선택"}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {UPLOAD_EXTENSIONS.join(", ")} · 최대 {MAX_UPLOAD_MB}MB
                    </span>
                  </label>
                  <input
                    key={inputKey}
                    id="upload-file"
                    type="file"
                    accept={UPLOAD_EXTENSIONS.join(",")}
                    className="sr-only"
                    onChange={(event) => field.onChange(event.target.files?.[0])}
                  />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="upload-name">데이터셋 이름 (선택)</FieldLabel>
                  <Input {...field} id="upload-name" placeholder="예: 11월 2주차 두께 측정" />
                  <FieldDescription>비워 두면 파일명을 이름으로 씁니다.</FieldDescription>
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <Button type="submit" disabled={upload.isPending} className="w-full sm:w-auto">
              <Upload />
              {upload.isPending ? "업로드 중..." : "업로드"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

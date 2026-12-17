"use client";

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { ColumnSelect } from "@/components/analysis/column-select";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ColumnInfo, ColumnKind } from "@/lib/api/client";

/** ColumnField 속성 */
interface ColumnFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  description?: string;
  columns: ColumnInfo[];
  kinds?: ColumnKind[];
  noneLabel?: string;
}

/**
 * React Hook Form에 연결된 컬럼 선택 필드 (라벨, 설명, 오류 메시지 포함)
 * @param props 폼 control, 필드 이름, 라벨, 컬럼 후보
 */
export function ColumnField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  columns,
  kinds,
  noneLabel,
}: ColumnFieldProps<T>) {
  const id = `field-${name}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <ColumnSelect
            id={id}
            columns={columns}
            kinds={kinds}
            value={(field.value as string | null) ?? null}
            onChange={field.onChange}
            noneLabel={noneLabel}
            invalid={fieldState.invalid}
          />
          {description ? <FieldDescription>{description}</FieldDescription> : null}
          {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
        </Field>
      )}
    />
  );
}

/** NumberTextField 속성 */
interface NumberTextFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  placeholder?: string;
}

/**
 * 숫자를 문자열로 입력받는 필드 (빈 값 허용, 검증은 Zod 스키마에서)
 * @param props 폼 control, 필드 이름, 라벨
 */
export function NumberTextField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
}: NumberTextFieldProps<T>) {
  const id = `field-${name}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Input
            {...field}
            id={id}
            inputMode="decimal"
            placeholder={placeholder}
            aria-invalid={fieldState.invalid}
          />
          {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
        </Field>
      )}
    />
  );
}

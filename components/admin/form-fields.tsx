"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

/**
 * Ô nhập có nhãn, gợi ý và lỗi cho form quản trị. Tất cả là controlled; `error` lấy từ
 * `fieldErrors[<đường dẫn>]` của `ActionResult`.
 */
type Base<T> = { label: string; value: T; onChange: (value: T) => void; description?: string; error?: string; disabled?: boolean; className?: string };

function describedBy(id: string, description?: string, error?: string) {
  return [description && `${id}-mo-ta`, error && `${id}-loi`].filter(Boolean).join(" ") || undefined;
}

function Wrapper({ id, label, description, error, className, children }: Pick<Base<unknown>, "label" | "description" | "error" | "className"> & { id: string; children: React.ReactNode }) {
  return (
    <Field data-invalid={!!error || undefined} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {description && <FieldDescription id={`${id}-mo-ta`}>{description}</FieldDescription>}
      {error && <FieldError id={`${id}-loi`}>{error}</FieldError>}
    </Field>
  );
}

export function TextField({ type = "text", placeholder, inputMode, autoComplete, required, maxLength, ...p }: Base<string> &
  Pick<React.ComponentProps<"input">, "type" | "placeholder" | "inputMode" | "autoComplete" | "required" | "maxLength">) {
  const id = useId();
  return (
    <Wrapper id={id} {...p}>
      <Input
        id={id} type={type} value={p.value} placeholder={placeholder} inputMode={inputMode} autoComplete={autoComplete}
        required={required} maxLength={maxLength} disabled={p.disabled} aria-invalid={!!p.error || undefined}
        aria-describedby={describedBy(id, p.description, p.error)} onChange={(e) => p.onChange(e.target.value)}
      />
    </Wrapper>
  );
}

/** Số hoặc để trống (`null`). */
export function NumberField({ min, max, step, ...p }: Base<number | null> & { min?: number; max?: number; step?: number }) {
  const id = useId();
  return (
    <Wrapper id={id} {...p}>
      <Input
        id={id} type="number" value={p.value ?? ""} min={min} max={max} step={step} disabled={p.disabled}
        aria-invalid={!!p.error || undefined} aria-describedby={describedBy(id, p.description, p.error)}
        onChange={(e) => p.onChange(e.target.value === "" ? null : e.target.valueAsNumber)}
      />
    </Wrapper>
  );
}

export function TextareaField({ rows = 4, placeholder, maxLength, ...p }: Base<string> & { rows?: number; placeholder?: string; maxLength?: number }) {
  const id = useId();
  return (
    <Wrapper id={id} {...p}>
      <Textarea
        id={id} value={p.value} rows={rows} placeholder={placeholder} maxLength={maxLength} disabled={p.disabled}
        aria-invalid={!!p.error || undefined} aria-describedby={describedBy(id, p.description, p.error)}
        onChange={(e) => p.onChange(e.target.value)}
      />
    </Wrapper>
  );
}

export function SelectField<T extends string>({ options, placeholder = "Chọn", ...p }: Base<T> & { options: readonly { value: T; label: string }[]; placeholder?: string }) {
  const id = useId();
  return (
    <Wrapper id={id} {...p}>
      <Select items={options} value={p.value} onValueChange={(v) => v !== null && p.onChange(v as T)} disabled={p.disabled}>
        <SelectTrigger id={id} className="w-full" aria-invalid={!!p.error || undefined} aria-describedby={describedBy(id, p.description, p.error)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Wrapper>
  );
}

export function SwitchField({ label, value, onChange, description, error, disabled, className }: Base<boolean>) {
  const id = useId();
  return (
    <Field orientation="horizontal" data-invalid={!!error || undefined} className={className}>
      <Switch id={id} checked={value} onCheckedChange={onChange} disabled={disabled} aria-describedby={describedBy(id, description, error)} />
      <div className="grid gap-1">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description && <FieldDescription id={`${id}-mo-ta`}>{description}</FieldDescription>}
        {error && <FieldError id={`${id}-loi`}>{error}</FieldError>}
      </div>
    </Field>
  );
}

/** Danh sách dòng chữ ngắn: điểm đến, khách sạn, dịch vụ bao gồm… */
export function StringListField({ label, value, onChange, description, error, addLabel = "Thêm dòng", disabled, className }: Base<string[]> & { addLabel?: string }) {
  const id = useId();
  return (
    <Field data-invalid={!!error || undefined} className={className}>
      <FieldLabel id={id}>{label}</FieldLabel>
      <div role="group" aria-labelledby={id} className="grid gap-2">
        {value.map((item, i) => (
          <div key={i} className="flex gap-2">
            <Input value={item} disabled={disabled} aria-label={`${label}, dòng ${i + 1}`} onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))} />
            <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={`Xóa dòng ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <XIcon />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="justify-self-start" disabled={disabled} onClick={() => onChange([...value, ""])}>
          <PlusIcon data-icon="inline-start" />
          {addLabel}
        </Button>
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

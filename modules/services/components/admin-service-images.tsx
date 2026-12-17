"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { TextField } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import type { FieldErrors } from "@/lib/action-result";
import { ImageField } from "@/modules/media/components/image-field";

export type ServiceImageValue = { url: string; title: string; caption: string };

/** Ảnh minh họa của dịch vụ (ví dụ các loại xe): thêm, bớt, đổi thứ tự, đặt tiêu đề và chú thích. */
export function AdminServiceImages({ value, onChange, errors, error }: {
  value: ServiceImageValue[];
  onChange: (next: ServiceImageValue[]) => void;
  errors: FieldErrors;
  error?: string;
}) {
  const update = (index: number, patch: Partial<ServiceImageValue>) =>
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const move = (index: number, by: -1 | 1) => {
    const next = [...value];
    [next[index], next[index + by]] = [next[index + by]!, next[index]!];
    onChange(next);
  };

  return (
    <div className="grid gap-4">
      {value.length === 0 && <p className="text-sm text-muted-foreground">Chưa có ảnh minh họa.</p>}
      {value.map((item, index) => (
        <fieldset key={index} className="grid gap-4 rounded-lg border bg-background p-4">
          <legend className="px-1 text-sm font-medium">Ảnh {index + 1}</legend>
          <ImageField label="Ảnh" value={item.url} onChange={(url) => update(index, { url })} error={errors[`images.${index}.url`]} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Tiêu đề" value={item.title} maxLength={120} onChange={(title) => update(index, { title })} error={errors[`images.${index}.title`]} />
            <TextField label="Chú thích" value={item.caption} maxLength={300} onChange={(caption) => update(index, { caption })} error={errors[`images.${index}.caption`]} />
          </div>
          <div className="flex flex-wrap gap-1">
            <Button type="button" variant="ghost" size="sm" disabled={index === 0} onClick={() => move(index, -1)}>
              <ArrowUpIcon data-icon="inline-start" />
              Lên<span className="sr-only"> ảnh {index + 1}</span>
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={index === value.length - 1} onClick={() => move(index, 1)}>
              <ArrowDownIcon data-icon="inline-start" />
              Xuống<span className="sr-only"> ảnh {index + 1}</span>
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(value.filter((_, i) => i !== index))}>
              <Trash2Icon data-icon="inline-start" />
              Xóa<span className="sr-only"> ảnh {index + 1}</span>
            </Button>
          </div>
        </fieldset>
      ))}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="button" variant="outline" className="justify-self-start" disabled={value.length >= 24} onClick={() => onChange([...value, { url: "", title: "", caption: "" }])}>
        <PlusIcon data-icon="inline-start" />
        Thêm ảnh
      </Button>
    </div>
  );
}

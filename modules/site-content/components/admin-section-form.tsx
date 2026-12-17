"use client";

import { ArrowDownIcon, ArrowUpIcon, ExternalLinkIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRef } from "react";
import { MarkdownField } from "@/components/admin/markdown-field";
import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import type { FieldErrors } from "@/lib/action-result";
import { ImageField } from "@/modules/media/components/image-field";
import { saveSection } from "@/modules/site-content/actions/save-section";
import { AdminFormBar } from "@/modules/site-content/components/admin-form-bar";
import { errorKey, getIn, type Path, setIn } from "@/modules/site-content/lib/form-path";
import { isLegalKey } from "@/modules/site-content/lib/legal";
import { type FieldDef, type LeafField, type ListField, SECTION_FORMS, SECTION_PUBLIC_PATHS } from "@/modules/site-content/lib/section-fields";
import { useAdminForm } from "@/modules/site-content/lib/use-admin-form";
import { SECTION_LABELS, type SectionKey } from "@/modules/site-content/schemas/sections";
import { AdminLinkButton } from "./admin-link-button";

type Values = Record<string, unknown>;
type Update = (path: Path, value: unknown) => void;

const str = (value: unknown) => (typeof value === "string" ? value : "");

function blankItem(fields: LeafField[]): Values {
  return Object.fromEntries(fields.map((f) => [f.name, f.kind === "select" ? f.options[0]!.value : f.kind === "switch" ? false : ""]));
}

function Leaf({ field, path, values, errors, update }: { field: LeafField; path: Path; values: Values; errors: FieldErrors; update: Update }) {
  const value = getIn(values, path);
  const error = errors[errorKey(path)];
  const common = { label: field.label, description: field.hint, error };
  switch (field.kind) {
    case "text":
    case "link":
      return <TextField {...common} value={str(value)} inputMode={field.kind === "link" ? "url" : undefined} onChange={(v) => update(path, v)} />;
    case "email":
      return <TextField {...common} type="email" inputMode="email" autoComplete="off" value={str(value)} onChange={(v) => update(path, v)} />;
    case "tel":
      return <TextField {...common} type="tel" inputMode="tel" autoComplete="off" value={str(value)} onChange={(v) => update(path, v)} />;
    case "title":
      return <TextareaField {...common} rows={2} value={str(value)} onChange={(v) => update(path, v)} />;
    case "textarea":
      return <TextareaField {...common} rows={field.rows ?? 3} value={str(value)} onChange={(v) => update(path, v)} />;
    case "markdown":
      return <MarkdownField label={field.label} description={field.hint} error={error} rows={field.rows} value={str(value)} onChange={(v) => update(path, v)} />;
    case "image":
      return <ImageField {...common} value={str(value)} onChange={(v) => update(path, v)} />;
    case "switch":
      return <SwitchField {...common} value={value === true} onChange={(v) => update(path, v)} />;
    case "select":
      return <SelectField {...common} options={field.options} value={str(value)} onChange={(v) => update(path, v)} />;
  }
}

function ListEditor({ field, values, errors, update }: { field: ListField; values: Values; errors: FieldErrors; update: Update }) {
  const items = (Array.isArray(values[field.name]) ? values[field.name] : []) as Values[];
  const set = (next: Values[]) => update([field.name], next);
  const move = (index: number, by: -1 | 1) => {
    const next = [...items];
    [next[index], next[index + by]] = [next[index + by]!, next[index]!];
    set(next);
  };
  const min = field.min ?? 0;
  const error = errors[field.name];

  return (
    <FieldSet>
      <FieldLegend variant="label">{field.label}</FieldLegend>
      {field.hint && <FieldDescription>{field.hint}</FieldDescription>}
      {items.length === 0 && <p className="text-sm text-muted-foreground">Chưa có mục nào.</p>}
      <div className="grid gap-4">
        {items.map((_, index) => (
          <fieldset key={index} className="grid gap-4 rounded-lg border bg-background p-4">
            <legend className="px-1 text-sm font-medium">{field.itemLabel} {index + 1}</legend>
            {field.fields.map((leaf) => (
              <Leaf key={leaf.name} field={leaf} path={[field.name, index, leaf.name]} values={values} errors={errors} update={update} />
            ))}
            <div className="flex flex-wrap gap-1">
              <Button type="button" variant="ghost" size="sm" disabled={index === 0} onClick={() => move(index, -1)}>
                <ArrowUpIcon data-icon="inline-start" />
                Lên<span className="sr-only"> {field.itemLabel.toLowerCase()} {index + 1}</span>
              </Button>
              <Button type="button" variant="ghost" size="sm" disabled={index === items.length - 1} onClick={() => move(index, 1)}>
                <ArrowDownIcon data-icon="inline-start" />
                Xuống<span className="sr-only"> {field.itemLabel.toLowerCase()} {index + 1}</span>
              </Button>
              <Button type="button" variant="ghost" size="sm" disabled={items.length <= min} onClick={() => set(items.filter((_, i) => i !== index))}>
                <Trash2Icon data-icon="inline-start" />
                Xóa<span className="sr-only"> {field.itemLabel.toLowerCase()} {index + 1}</span>
              </Button>
            </div>
          </fieldset>
        ))}
      </div>
      {error && <FieldError role="alert">{error}</FieldError>}
      <Field>
        <Button type="button" variant="outline" className="justify-self-start" disabled={items.length >= field.max} onClick={() => set([...items, blankItem(field.fields)])}>
          <PlusIcon data-icon="inline-start" />
          {field.addLabel}
        </Button>
        {min > 0 && <FieldDescription>Cần ít nhất {min} mục, tối đa {field.max}.</FieldDescription>}
      </Field>
    </FieldSet>
  );
}

function Def({ def, values, errors, update }: { def: FieldDef; values: Values; errors: FieldErrors; update: Update }) {
  return def.kind === "list" ? (
    <ListEditor field={def} values={values} errors={errors} update={update} />
  ) : (
    <Leaf field={def} path={[def.name]} values={values} errors={errors} update={update} />
  );
}

/** Form sửa một khu vực nội dung website, dựng từ `SECTION_FORMS` và kiểm bằng schema ở server. */
export function AdminSectionForm({ sectionKey, initial, updatedAt }: { sectionKey: SectionKey; initial: Values; updatedAt: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAdminForm({
    formRef,
    initial,
    updatedAt,
    submit: (values, version) => saveSection({ key: sectionKey, data: values, updatedAt: version }),
  });
  const update: Update = (path, value) => form.setValues((v) => setIn(v, path, value));
  const published = isLegalKey(sectionKey) && initial.published === true;

  return (
    <form method="post" ref={formRef} onSubmit={form.onSubmit} noValidate className="grid gap-6">
      {SECTION_FORMS[sectionKey].map((group, index) => (
        <section key={group.title ?? index} className="grid gap-5 rounded-lg border bg-card p-4 sm:p-6">
          {group.title && <h2 className="text-base font-semibold">{group.title}</h2>}
          {group.description && <p className="-mt-3 text-sm text-muted-foreground">{group.description}</p>}
          {group.fields.map((def) => (
            <Def key={def.name} def={def} values={form.values} errors={form.errors} update={update} />
          ))}
        </section>
      ))}
      <AdminFormBar dirty={form.dirty} pending={form.pending} error={form.formError}>
        {(!isLegalKey(sectionKey) || published) && (
          <AdminLinkButton variant="ghost" external href={SECTION_PUBLIC_PATHS[sectionKey]}>
            <ExternalLinkIcon data-icon="inline-start" />
            Xem trang<span className="sr-only"> {SECTION_LABELS[sectionKey]} (mở tab mới)</span>
          </AdminLinkButton>
        )}
      </AdminFormBar>
    </form>
  );
}

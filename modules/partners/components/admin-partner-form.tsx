"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { SelectField, TextareaField, TextField } from "@/components/admin/form-fields";
import { ConfirmButton } from "@/components/admin/confirm-button";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { createPartner, deletePartner, updatePartner } from "@/modules/partners/actions/partner";
import { ImageField } from "@/modules/media/components/image-field";
import { AdminFormBar } from "@/modules/site-content/components/admin-form-bar";
import { useAdminForm } from "@/modules/site-content/lib/use-admin-form";
import { AdminLinkButton } from "@/modules/site-content/components/admin-link-button";

export type PartnerFormValues = { name: string; logo: string; url: string; description: string; status: PublishStatus };

const EMPTY_PARTNER: PartnerFormValues = { name: "", logo: "", url: "", description: "", status: "draft" };

const STATUS_OPTIONS = [
  { value: "draft", label: "Bản nháp" },
  { value: "published", label: "Đang hiển thị" },
] as const;

/** Form thêm và sửa đối tác. `existing` có thì là sửa. */
export function AdminPartnerForm({ existing }: { existing?: { id: string; updatedAt: string; values: PartnerFormValues } }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAdminForm({
    formRef,
    initial: existing?.values ?? EMPTY_PARTNER,
    updatedAt: existing?.updatedAt ?? "",
    submit: (values, updatedAt) => (existing ? updatePartner({ ...values, id: existing.id, updatedAt }) : createPartner(values)),
    onSaved: (data) => {
      if (!existing) router.replace(`/admin/doi-tac/${data.id}`);
    },
  });
  const { values, setValues, errors } = form;
  const set = <K extends keyof PartnerFormValues>(key: K, value: PartnerFormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  return (
    <form method="post" ref={formRef} onSubmit={form.onSubmit} noValidate className="grid gap-6">
      <section className="grid gap-5 rounded-lg border bg-card p-4 sm:p-6">
        <TextField label="Tên đối tác" value={values.name} maxLength={120} error={errors.name} onChange={(v) => set("name", v)} />
        <ImageField label="Logo" value={values.logo} error={errors.logo} onChange={(v) => set("logo", v)} description="Để trống thì website chỉ hiện tên đối tác." />
        <TextField label="Website" type="url" inputMode="url" value={values.url} maxLength={500} error={errors.url} description="Bắt đầu bằng https://. Có thể để trống." onChange={(v) => set("url", v)} />
        <TextareaField label="Giới thiệu ngắn" value={values.description} rows={3} maxLength={400} error={errors.description} onChange={(v) => set("description", v)} />
        <SelectField label="Trạng thái" value={values.status} options={STATUS_OPTIONS} error={errors.status} description="Bản nháp không xuất hiện trên website." onChange={(v) => set("status", v)} />
      </section>
      <AdminFormBar dirty={form.dirty} pending={form.pending} error={form.formError} saveLabel={existing ? "Lưu thay đổi" : "Thêm đối tác"}>
        {existing ? (
          <ConfirmButton
            variant="ghost"
            title="Xóa đối tác này?"
            description={`"${existing.values.name}" sẽ bị xóa vĩnh viễn. Nếu chỉ muốn tạm ngừng hiển thị, hãy chuyển về bản nháp.`}
            confirmLabel="Xóa vĩnh viễn"
            onConfirm={() => deletePartner({ id: existing.id })}
            onDone={() => router.replace("/admin/doi-tac")}
          >
            <Trash2Icon data-icon="inline-start" />
            Xóa
          </ConfirmButton>
        ) : (
          <AdminLinkButton variant="ghost" href="/admin/doi-tac">Hủy</AdminLinkButton>
        )}
      </AdminFormBar>
    </form>
  );
}

"use client";

import { ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MarkdownField } from "@/components/admin/markdown-field";
import { SelectField, TextareaField, TextField } from "@/components/admin/form-fields";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { slugify } from "@/lib/text/slug";
import { ImageField } from "@/modules/media/components/image-field";
import { createService, deleteService, updateService } from "@/modules/services/actions/service";
import { AdminFormBar } from "@/modules/site-content/components/admin-form-bar";
import { useAdminForm } from "@/modules/site-content/lib/use-admin-form";
import { AdminServiceImages, type ServiceImageValue } from "./admin-service-images";
import { AdminLinkButton } from "@/modules/site-content/components/admin-link-button";

export type ServiceFormValues = {
  slug: string;
  title: string;
  topic: string;
  summary: string;
  body: string;
  image: string;
  status: PublishStatus;
  images: ServiceImageValue[];
};

export const EMPTY_SERVICE: ServiceFormValues = { slug: "", title: "", topic: "", summary: "", body: "", image: "", status: "draft", images: [] };

const STATUS_OPTIONS = [
  { value: "draft", label: "Bản nháp" },
  { value: "published", label: "Đang hiển thị" },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 rounded-lg border bg-card p-4 sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Form tạo và sửa dịch vụ. `existing` có thì là sửa. */
export function AdminServiceForm({ existing }: { existing?: { id: string; updatedAt: string; values: ServiceFormValues } }) {
  const router = useRouter();
  const [slugTouched, setSlugTouched] = useState(!!existing);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAdminForm({
    formRef,
    initial: existing?.values ?? EMPTY_SERVICE,
    updatedAt: existing?.updatedAt ?? "",
    submit: (values, updatedAt) => (existing ? updateService({ ...values, id: existing.id, updatedAt }) : createService(values)),
    onSaved: (data) => {
      if (!existing) router.replace(`/admin/dich-vu/${data.id}`);
    },
  });
  const { values, setValues, errors } = form;
  const set = <K extends keyof ServiceFormValues>(key: K, value: ServiceFormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  return (
    <form method="post" ref={formRef} onSubmit={form.onSubmit} noValidate className="grid gap-6">
      <Section title="Thông tin chính">
        <TextField
          label="Tên dịch vụ"
          value={values.title}
          maxLength={120}
          error={errors.title}
          onChange={(title) => setValues((v) => ({ ...v, title, slug: slugTouched ? v.slug : slugify(title) }))}
        />
        <TextField
          label="Đường dẫn"
          value={values.slug}
          maxLength={120}
          error={errors.slug}
          description={`Địa chỉ trên website: /dich-vu/${values.slug || "..."}. Tự lấy từ tên cho đến khi bạn sửa tay.`}
          onChange={(slug) => {
            setSlugTouched(slug !== "");
            set("slug", slug);
          }}
        />
        <TextField label="Nhóm" value={values.topic} maxLength={80} error={errors.topic} description="Dòng nhỏ phía trên tên dịch vụ. Có thể để trống." onChange={(v) => set("topic", v)} />
        <TextareaField label="Tóm tắt" value={values.summary} rows={3} maxLength={400} error={errors.summary} description="Một đến hai câu, hiện dưới tên dịch vụ và trong danh sách." onChange={(v) => set("summary", v)} />
        <ImageField label="Ảnh đại diện" value={values.image} error={errors.image} onChange={(v) => set("image", v)} description="Để trống thì website dùng ảnh mặc định." />
      </Section>
      <Section title="Nội dung">
        <MarkdownField label="Nội dung chi tiết" value={values.body} error={errors.body} onChange={(v) => set("body", v)} />
      </Section>
      <Section title="Ảnh minh họa">
        <AdminServiceImages value={values.images} errors={errors} error={errors.images} onChange={(images) => set("images", images)} />
      </Section>
      <Section title="Hiển thị">
        <SelectField label="Trạng thái" value={values.status} options={STATUS_OPTIONS} error={errors.status} description="Bản nháp không xuất hiện trên website." onChange={(v) => set("status", v)} />
        {existing && values.status === "published" && (
          <AdminLinkButton variant="outline" className="justify-self-start" external href={`/dich-vu/${values.slug}`}>
            <ExternalLinkIcon data-icon="inline-start" />
            Xem trên website<span className="sr-only"> (mở tab mới)</span>
          </AdminLinkButton>
        )}
      </Section>
      <AdminFormBar dirty={form.dirty} pending={form.pending} error={form.formError} saveLabel={existing ? "Lưu thay đổi" : "Tạo dịch vụ"}>
        {existing ? (
          <ConfirmButton
            variant="ghost"
            title="Xóa dịch vụ này?"
            description={`"${existing.values.title}" sẽ bị xóa vĩnh viễn cùng các ảnh minh họa. Nếu chỉ muốn tạm ngừng hiển thị, hãy chuyển về bản nháp.`}
            confirmLabel="Xóa vĩnh viễn"
            onConfirm={() => deleteService({ id: existing.id })}
            onDone={() => router.replace("/admin/dich-vu")}
          >
            <Trash2Icon data-icon="inline-start" />
            Xóa
          </ConfirmButton>
        ) : (
          <AdminLinkButton variant="ghost" href="/admin/dich-vu">Hủy</AdminLinkButton>
        )}
      </AdminFormBar>
    </form>
  );
}

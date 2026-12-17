"use client";

import { ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MarkdownField } from "@/components/admin/markdown-field";
import { SelectField, TextareaField, TextField } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { slugify } from "@/lib/text/slug";
import { formatDate } from "@/modules/audit/lib/format";
import { ImageField } from "@/modules/media/components/image-field";
import { createPost, deletePost, updatePost } from "@/modules/posts/actions/post";
import { AdminFormBar } from "@/modules/site-content/components/admin-form-bar";
import { useAdminForm } from "@/modules/site-content/lib/use-admin-form";
import { AdminLinkButton } from "@/modules/site-content/components/admin-link-button";

export type PostFormValues = {
  slug: string;
  title: string;
  topic: string;
  summary: string;
  body: string;
  image: string;
  imageAlt: string;
  status: PublishStatus;
  seoTitle: string;
  seoDescription: string;
};

const EMPTY_POST: PostFormValues = {
  slug: "", title: "", topic: "", summary: "", body: "", image: "", imageAlt: "", status: "draft", seoTitle: "", seoDescription: "",
};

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

/** Form tạo và sửa bài cẩm nang. `existing` có thì là sửa. */
export function AdminPostForm({ existing, topics }: {
  existing?: { id: string; updatedAt: string; publishedAt: string | null; values: PostFormValues };
  topics: string[];
}) {
  const router = useRouter();
  const [slugTouched, setSlugTouched] = useState(!!existing);
  const [publishedAt, setPublishedAt] = useState(existing?.publishedAt ?? null);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAdminForm({
    formRef,
    initial: existing?.values ?? EMPTY_POST,
    updatedAt: existing?.updatedAt ?? "",
    submit: (values, updatedAt) => (existing ? updatePost({ ...values, id: existing.id, updatedAt }) : createPost(values)),
    onSaved: (data) => {
      setPublishedAt(data.publishedAt);
      if (!existing) router.replace(`/admin/cam-nang/${data.id}`);
    },
  });
  const { values, setValues, errors } = form;
  const set = <K extends keyof PostFormValues>(key: K, value: PostFormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  return (
    <form method="post" ref={formRef} onSubmit={form.onSubmit} noValidate className="grid gap-6">
      <Section title="Thông tin chính">
        <TextField
          label="Tiêu đề"
          value={values.title}
          maxLength={160}
          error={errors.title}
          onChange={(title) => setValues((v) => ({ ...v, title, slug: slugTouched ? v.slug : slugify(title) }))}
        />
        <TextField
          label="Đường dẫn"
          value={values.slug}
          maxLength={120}
          error={errors.slug}
          description={`Địa chỉ trên website: /cam-nang/${values.slug || "..."}. Tự lấy từ tiêu đề cho đến khi bạn sửa tay.`}
          onChange={(slug) => {
            setSlugTouched(slug !== "");
            set("slug", slug);
          }}
        />
        <div className="grid gap-2">
          <TextField label="Chủ đề" value={values.topic} maxLength={60} error={errors.topic} description="Dùng để lọc bài trên trang cẩm nang. Có thể để trống." onChange={(v) => set("topic", v)} />
          {topics.length > 0 && (
            <div role="group" aria-label="Chủ đề đã dùng" className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Đã dùng:</span>
              {topics.map((topic) => (
                <Button key={topic} type="button" size="xs" variant={values.topic === topic ? "secondary" : "outline"} aria-pressed={values.topic === topic} onClick={() => set("topic", topic)}>
                  {topic}
                </Button>
              ))}
            </div>
          )}
        </div>
        <TextareaField label="Tóm tắt" value={values.summary} rows={3} maxLength={400} error={errors.summary} description="Hiện trong danh sách bài và dưới tiêu đề." onChange={(v) => set("summary", v)} />
        <ImageField label="Ảnh bìa" value={values.image} error={errors.image} onChange={(v) => set("image", v)} />
        <TextField label="Mô tả ảnh bìa" value={values.imageAlt} maxLength={200} error={errors.imageAlt} description="Một câu mô tả điều nhìn thấy trong ảnh." onChange={(v) => set("imageAlt", v)} />
      </Section>
      <Section title="Nội dung bài">
        <MarkdownField label="Nội dung" rows={20} value={values.body} error={errors.body} onChange={(v) => set("body", v)} />
      </Section>
      <Section title="Hiển thị trên Google">
        <TextField label="Tiêu đề SEO" value={values.seoTitle} maxLength={70} error={errors.seoTitle} description={`${values.seoTitle.length}/70 ký tự. Để trống thì dùng tiêu đề bài.`} onChange={(v) => set("seoTitle", v)} />
        <TextareaField label="Mô tả SEO" value={values.seoDescription} rows={3} maxLength={200} error={errors.seoDescription} description={`${values.seoDescription.length}/200 ký tự. Để trống thì dùng tóm tắt.`} onChange={(v) => set("seoDescription", v)} />
      </Section>
      <Section title="Hiển thị">
        <SelectField label="Trạng thái" value={values.status} options={STATUS_OPTIONS} error={errors.status} description="Bản nháp không xuất hiện trên website." onChange={(v) => set("status", v)} />
        <p className="text-sm text-muted-foreground">
          {publishedAt ? `Đăng lần đầu ngày ${formatDate(new Date(publishedAt))}.` : existing?.values.status === "published" ? "Bài chuyển từ website cũ, chưa rõ ngày đăng nên trang khách không hiện ngày." : "Ngày đăng được ghi lại ở lần hiển thị đầu tiên."}
        </p>
        {existing && values.status === "published" && (
          <AdminLinkButton variant="outline" className="justify-self-start" external href={`/cam-nang/${values.slug}`}>
            <ExternalLinkIcon data-icon="inline-start" />
            Xem trên website<span className="sr-only"> (mở tab mới)</span>
          </AdminLinkButton>
        )}
      </Section>
      <AdminFormBar dirty={form.dirty} pending={form.pending} error={form.formError} saveLabel={existing ? "Lưu thay đổi" : "Tạo bài viết"}>
        {existing ? (
          <ConfirmButton
            variant="ghost"
            title="Xóa bài viết này?"
            description={`"${existing.values.title}" sẽ bị xóa vĩnh viễn. Nếu chỉ muốn tạm ngừng hiển thị, hãy chuyển về bản nháp.`}
            confirmLabel="Xóa vĩnh viễn"
            onConfirm={() => deletePost({ id: existing.id })}
            onDone={() => router.replace("/admin/cam-nang")}
          >
            <Trash2Icon data-icon="inline-start" />
            Xóa
          </ConfirmButton>
        ) : (
          <AdminLinkButton variant="ghost" href="/admin/cam-nang">Hủy</AdminLinkButton>
        )}
      </AdminFormBar>
    </form>
  );
}

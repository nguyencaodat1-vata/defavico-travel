import { z } from "zod";
import { idSchema, publishStatusSchema, requiredLine, slugSchema, textLine, updatedAtSchema } from "@/modules/site-content/lib/validators";
import { imageUrl } from "@/modules/site-content/schemas/sections";

export const postFieldsSchema = z
  .object({
    slug: slugSchema,
    title: requiredLine(160),
    topic: textLine(60),
    summary: textLine(400),
    /** Markdown giới hạn, xem `lib/text/rich-text.ts`. */
    body: z.string().max(60_000, "Tối đa 60.000 ký tự"),
    image: imageUrl,
    imageAlt: textLine(200),
    status: publishStatusSchema,
    seoTitle: textLine(70),
    seoDescription: textLine(200),
  })
  .refine((v) => v.status === "draft" || v.body.trim() !== "", {
    path: ["body"],
    message: "Bài đang hiển thị cần có nội dung. Viết nội dung hoặc chuyển về bản nháp.",
  })
  .refine((v) => v.image === "" || v.imageAlt !== "", {
    path: ["imageAlt"],
    message: "Mô tả ảnh giúp người dùng đọc màn hình và hiện khi ảnh lỗi",
  });
export type PostFields = z.input<typeof postFieldsSchema>;

export const createPostSchema = postFieldsSchema;
export const updatePostSchema = z.object({ id: idSchema, updatedAt: updatedAtSchema }).and(postFieldsSchema);
export const postStatusSchema = z.object({ id: idSchema, status: publishStatusSchema, updatedAt: updatedAtSchema });
export const postIdSchema = z.object({ id: idSchema });

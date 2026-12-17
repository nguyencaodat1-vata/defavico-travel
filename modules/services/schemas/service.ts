import { z } from "zod";
import { idSchema, publishStatusSchema, requiredLine, slugSchema, textLine, updatedAtSchema } from "@/modules/site-content/lib/validators";
import { imageUrl } from "@/modules/site-content/schemas/sections";

export const serviceImageSchema = z.object({
  url: imageUrl.min(1, "Chọn ảnh"),
  title: textLine(120),
  caption: textLine(300),
});

export const serviceFieldsSchema = z
  .object({
    slug: slugSchema,
    title: requiredLine(120),
    topic: textLine(80),
    summary: textLine(400),
    /** Markdown giới hạn như bài viết. */
    body: z.string().max(40_000, "Tối đa 40.000 ký tự"),
    image: imageUrl,
    status: publishStatusSchema,
    images: z.array(serviceImageSchema).max(24, "Tối đa 24 ảnh"),
  })
  .refine((v) => v.status === "draft" || v.body.trim() !== "", {
    path: ["body"],
    message: "Dịch vụ đang hiển thị cần có nội dung. Viết nội dung hoặc chuyển về bản nháp.",
  });
export type ServiceFields = z.input<typeof serviceFieldsSchema>;

export const createServiceSchema = serviceFieldsSchema;
export const updateServiceSchema = z
  .object({ id: idSchema, updatedAt: updatedAtSchema })
  .and(serviceFieldsSchema);

export const serviceStatusSchema = z.object({ id: idSchema, status: publishStatusSchema, updatedAt: updatedAtSchema });
export const serviceIdSchema = z.object({ id: idSchema });
export const moveSchema = z.object({ id: idSchema, direction: z.enum(["up", "down"]) });

import { z } from "zod";
import { ALT_MAX_LENGTH } from "@/modules/media/lib/limits";

/** Một ảnh trong thư viện, dạng gửi xuống trình duyệt. */
export type MediaItem = {
  id: string;
  url: string;
  fileName: string;
  alt: string;
  mime: string;
  sizeBytes: number;
  createdAt: Date;
  /** Mốc chống ghi đè, ISO. */
  updatedAt: string;
};

/** Nơi một ảnh đang được dùng, kèm đường dẫn tới trang sửa. */
export type MediaUsage = { label: string; href: string };

export const mediaIdSchema = z.object({ id: z.uuid("Ảnh không hợp lệ.") });

export const updateMediaAltSchema = z.object({
  id: z.uuid("Ảnh không hợp lệ."),
  alt: z.string().trim().max(ALT_MAX_LENGTH, `Tối đa ${ALT_MAX_LENGTH} ký tự`),
  updatedAt: z.iso.datetime({ message: "Thiếu mốc thời gian. Hãy tải lại trang." }),
});
export type UpdateMediaAltInput = z.input<typeof updateMediaAltSchema>;

export const mediaSearchSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.number().int().min(1).max(10_000).catch(1),
});

/** Tham số `?tim=` và `?trang=` của trang thư viện ảnh. */
export function parseMediaParams(params: Record<string, string | string[] | undefined>): { q: string; page: number } {
  const rawPage = typeof params.trang === "string" ? params.trang.trim() : "";
  return mediaSearchSchema.parse({
    q: typeof params.tim === "string" ? params.tim : "",
    page: /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1,
  });
}

export function mediaHref({ q, page }: { q: string; page: number }): string {
  const query = new URLSearchParams();
  if (q) query.set("tim", q);
  if (page > 1) query.set("trang", String(page));
  const search = query.toString();
  return search ? `/admin/hinh-anh?${search}` : "/admin/hinh-anh";
}

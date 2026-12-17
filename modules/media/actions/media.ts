"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { db } from "@/lib/db";
import { mediaAssets } from "@/lib/db/schemas/site.schema";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { deleteObject, MEDIA_KEY_PATTERN, putObject } from "@/lib/storage";
import { writeAudit } from "@/modules/audit/lib/write";
import { authorize, FORBIDDEN_MESSAGE } from "@/modules/auth/lib/session";
import { detectImageKind, IMAGE_MIME } from "@/modules/media/lib/detect-image";
import { cleanFileName, MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/modules/media/lib/limits";
import { listMedia, toMediaItem } from "@/modules/media/queries/admin";
import { findMediaUsages } from "@/modules/media/queries/usage";
import {
  type MediaItem,
  type MediaUsage,
  mediaIdSchema,
  mediaSearchSchema,
  type UpdateMediaAltInput,
  updateMediaAltSchema,
} from "@/modules/media/schemas/media";

const NOT_FOUND = "Không tìm thấy ảnh. Có thể ảnh vừa bị xóa, hãy tải lại trang.";
const STALE = "Nội dung vừa được người khác thay đổi. Hãy tải lại trang.";
const PICKER_PAGE_SIZE = 48;

const returning = {
  id: mediaAssets.id,
  url: mediaAssets.url,
  fileName: mediaAssets.fileName,
  alt: mediaAssets.alt,
  mime: mediaAssets.mime,
  sizeBytes: mediaAssets.sizeBytes,
  createdAt: mediaAssets.createdAt,
  updatedAt: mediaAssets.updatedAt,
};

/**
 * Tải một ảnh lên. Trình duyệt đã thu nhỏ và mã hóa lại; server vẫn tự kiểm kích thước và loại ảnh
 * từ byte đầu tệp, đặt khóa ngẫu nhiên, không dùng tên tệp người dùng gửi làm đường dẫn.
 */
export async function uploadImage(formData: FormData): Promise<ActionResult<MediaItem>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const limit = await consumeRateLimit("upload", viewer.id);
  if (!limit.allowed) {
    return fail(`Bạn vừa tải lên rất nhiều ảnh. Hãy thử lại sau ${Math.ceil(limit.retryAfterSeconds / 60)} phút.`);
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Chưa chọn ảnh hoặc tệp trống.");
  if (file.size > MAX_UPLOAD_BYTES) return fail(`Ảnh lớn hơn ${MAX_UPLOAD_LABEL}. Hãy chọn ảnh nhỏ hơn.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectImageKind(bytes);
  if (!kind) return fail("Chỉ nhận ảnh JPEG, PNG hoặc WebP.");

  const key = `images/${randomUUID()}.${kind}`;
  if (!MEDIA_KEY_PATTERN.test(key)) return fail("Không tạo được tên ảnh. Hãy thử lại.");
  const fileName = cleanFileName(file.name, kind);

  let url: string;
  try {
    url = await putObject(key, bytes, IMAGE_MIME[kind]);
  } catch (error) {
    console.error("Không lưu được ảnh vào kho lưu trữ", error instanceof Error ? error.message : error);
    return fail("Không lưu được ảnh. Hãy thử lại sau ít phút.");
  }

  try {
    const row = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(mediaAssets)
        .values({ key, url, fileName, alt: "", mime: IMAGE_MIME[kind], sizeBytes: bytes.byteLength, uploadedBy: viewer.id })
        .returning(returning);
      await writeAudit(tx, viewer, {
        action: "media.upload",
        entityType: "media",
        entityId: inserted!.id,
        summary: `Tải ảnh ${fileName} lên thư viện`,
      });
      return inserted!;
    });
    return ok(toMediaItem(row), "Đã tải ảnh lên.");
  } catch (error) {
    await deleteObject(key).catch(() => undefined);
    throw error;
  }
}

/** Danh sách ảnh cho hộp "Chọn từ thư viện". */
export async function searchMediaLibrary(input: {
  q: string;
  page: number;
}): Promise<ActionResult<{ items: MediaItem[]; hasMore: boolean }>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const { q, page } = mediaSearchSchema.parse(input);
  const result = await listMedia({ q, page, pageSize: PICKER_PAGE_SIZE });
  return ok({ items: result.items, hasMore: page < result.pageCount });
}

/** Sửa mô tả ảnh (chữ thay thế). */
export async function updateMediaAlt(input: UpdateMediaAltInput): Promise<ActionResult<MediaItem>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = updateMediaAltSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, alt, updatedAt } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult<MediaItem>> => {
    const [current] = await tx
      .select({ fileName: mediaAssets.fileName, alt: mediaAssets.alt, updatedAt: mediaAssets.updatedAt })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, id))
      .for("update");
    if (!current) return fail(NOT_FOUND);
    if (current.updatedAt.getTime() !== new Date(updatedAt).getTime()) return fail(STALE);
    const [row] = await tx.update(mediaAssets).set({ alt }).where(eq(mediaAssets.id, id)).returning(returning);
    if (current.alt !== alt) {
      await writeAudit(tx, viewer, {
        action: "media.alt",
        entityType: "media",
        entityId: id,
        summary: `Sửa mô tả ảnh ${current.fileName}`,
      });
    }
    return ok(toMediaItem(row!), "Đã lưu mô tả ảnh.");
  });
  if (result.ok) refresh();
  return result;
}

export type DeleteMediaResult = ActionResult | { ok: false; message: string; usages: MediaUsage[] };

/** Xóa ảnh khỏi thư viện. Ảnh đang được dùng thì từ chối và liệt kê nơi dùng. */
export async function deleteMedia(input: { id: string }): Promise<DeleteMediaResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = mediaIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id } = parsed.data;

  const result = await db.transaction(
    async (tx): Promise<{ ok: false; message: string; usages?: MediaUsage[] } | { ok: true; key: string }> => {
      const [asset] = await tx
        .select({ key: mediaAssets.key, fileName: mediaAssets.fileName })
        .from(mediaAssets)
        .where(eq(mediaAssets.id, id))
        .for("update");
      if (!asset) return { ok: false, message: NOT_FOUND };
      const usages = await findMediaUsages(tx, asset.key);
      if (usages.length > 0) {
        return { ok: false, message: "Ảnh đang được dùng nên chưa xóa được. Hãy thay ảnh ở những chỗ dưới đây trước.", usages };
      }
      await tx.delete(mediaAssets).where(eq(mediaAssets.id, id));
      await writeAudit(tx, viewer, {
        action: "media.delete",
        entityType: "media",
        entityId: id,
        summary: `Xóa ảnh ${asset.fileName} khỏi thư viện`,
      });
      return { ok: true, key: asset.key };
    },
  );
  if (!result.ok) return result.usages ? { ok: false, message: result.message, usages: result.usages } : fail(result.message);

  try {
    await deleteObject(result.key);
  } catch (error) {
    // Bản ghi đã xóa; tệp còn sót chỉ tốn chỗ, không lộ ra đâu.
    console.error("Không xóa được tệp ảnh trong kho lưu trữ", error instanceof Error ? error.message : error);
  }
  refresh();
  return ok(undefined, "Đã xóa ảnh.");
}

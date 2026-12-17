import "server-only";
import { count, desc, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { mediaAssets } from "@/lib/db/schemas/site.schema";
import type { MediaItem } from "@/modules/media/schemas/media";

/** Đọc trực tiếp, không cache; chỉ gọi sau `requirePage("content")` hoặc `authorize("content")`. */

const columns = {
  id: mediaAssets.id,
  url: mediaAssets.url,
  fileName: mediaAssets.fileName,
  alt: mediaAssets.alt,
  mime: mediaAssets.mime,
  sizeBytes: mediaAssets.sizeBytes,
  createdAt: mediaAssets.createdAt,
  updatedAt: mediaAssets.updatedAt,
};

type Row = { [K in keyof typeof columns]: (typeof mediaAssets.$inferSelect)[K] };

export function toMediaItem(row: Row): MediaItem {
  return { ...row, updatedAt: row.updatedAt.toISOString() };
}

/** Tìm theo tên tệp hoặc mô tả, không phân biệt hoa thường. */
function searchWhere(q: string): SQL | undefined {
  if (!q) return undefined;
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return or(ilike(mediaAssets.fileName, pattern), ilike(mediaAssets.alt, pattern));
}

export async function listMedia({ q, page, pageSize }: { q: string; page: number; pageSize: number }) {
  const where = searchWhere(q);
  const [rows, [total]] = await Promise.all([
    db
      .select(columns)
      .from(mediaAssets)
      .where(where)
      .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ n: count() }).from(mediaAssets).where(where),
  ]);
  const n = total?.n ?? 0;
  return { items: rows.map(toMediaItem), total: n, pageCount: Math.max(1, Math.ceil(n / pageSize)) };
}

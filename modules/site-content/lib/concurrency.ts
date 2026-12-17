import type { AnyColumn, SQL } from "drizzle-orm";
import { sql } from "drizzle-orm";

export const CONFLICT_MESSAGE = "Nội dung vừa được người khác thay đổi. Hãy tải lại trang.";

/**
 * Điều kiện "dòng chưa bị ai sửa từ lúc mở form". Postgres lưu micro giây còn JS chỉ có mili giây
 * nên so theo khoảng nhỏ hơn 1 ms thay vì so bằng.
 */
export function unchangedSince(column: AnyColumn, updatedAtIso: string): SQL {
  return sql`abs(extract(epoch from ${column}) - extract(epoch from ${updatedAtIso}::timestamptz)) < 0.001`;
}

/** Lỗi trùng khóa duy nhất của Postgres; Drizzle có thể bọc lỗi gốc trong `cause`. */
export function isUniqueViolation(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 5; depth++) {
    if (typeof e === "object" && "code" in e && (e as { code?: unknown }).code === "23505") return true;
    e = typeof e === "object" && "cause" in e ? (e as { cause?: unknown }).cause : undefined;
  }
  return false;
}

export const SLUG_TAKEN_MESSAGE = "Đường dẫn này đã được dùng. Hãy đổi sang đường dẫn khác.";

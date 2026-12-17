/**
 * Lỗi Postgres có thể nằm trong `cause` do Drizzle bọc lại. Thông điệp lỗi của Drizzle chứa câu SQL
 * kèm tham số (họ tên, email, ghi chú của khách) nên KHÔNG BAO GIỜ log hay trả nguyên lỗi: chỉ lấy
 * mã lỗi và tên ràng buộc.
 */
export type PgErrorInfo = { code?: string; constraint?: string; column?: string; table?: string };

export function pgErrorInfo(error: unknown): PgErrorInfo {
  for (let e: unknown = error, depth = 0; e && typeof e === "object" && depth < 5; depth++) {
    const candidate = e as { code?: unknown; constraint?: unknown; column?: unknown; table?: unknown; cause?: unknown };
    if (typeof candidate.code === "string" && /^[0-9A-Z]{5}$/.test(candidate.code)) {
      const text = (value: unknown) => (typeof value === "string" ? value : undefined);
      return { code: candidate.code, constraint: text(candidate.constraint), column: text(candidate.column), table: text(candidate.table) };
    }
    e = candidate.cause;
  }
  return {};
}

/** Tên ràng buộc duy nhất bị vi phạm, `null` nếu không phải lỗi trùng khóa. */
export function uniqueViolation(error: unknown): string | null {
  const info = pgErrorInfo(error);
  return info.code === "23505" ? (info.constraint ?? "") : null;
}

/** Ghi log lỗi không kèm dữ liệu khách: chỉ tên lỗi, mã Postgres, bảng, cột và ràng buộc. */
export function logSafely(scope: string, error: unknown): void {
  const info = pgErrorInfo(error);
  const name = error instanceof Error ? error.name : typeof error;
  const detail = [info.code, info.table, info.column, info.constraint].filter(Boolean).join(" ");
  console.error(`[yeu-cau] ${scope}: ${name}${detail ? ` ${detail}` : ""}`);
}

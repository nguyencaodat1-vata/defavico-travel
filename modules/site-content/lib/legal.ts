/** Dấu hiệu của đoạn còn thiếu thông tin trong trang pháp lý (xem `scripts/db/site-defaults.ts`). */
export const PLACEHOLDER_MARKER = "[CẦN BỔ SUNG";

export function countPlaceholders(body: string): number {
  return body.split(PLACEHOLDER_MARKER).length - 1;
}

export const PLACEHOLDER_PUBLISH_MESSAGE =
  "Trang còn các đoạn [CẦN BỔ SUNG ...]. Hãy điền đủ thông tin thật rồi mới bật hiển thị.";

export const LEGAL_KEYS = ["legalNotice", "privacy", "terms"] as const;
export function isLegalKey(key: string): boolean {
  return (LEGAL_KEYS as readonly string[]).includes(key);
}

/** Lỗi khi muốn công bố trang pháp lý; `null` nếu được phép. */
export function legalPublishError(data: { published: boolean; body: string }): string | null {
  return data.published && countPlaceholders(data.body) > 0 ? PLACEHOLDER_PUBLISH_MESSAGE : null;
}

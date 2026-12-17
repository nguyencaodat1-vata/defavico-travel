/**
 * Nhãn tiếng Việt cho `audit_logs.entity_type`. Khi ghi nhật ký, dùng một trong các khóa này để bộ
 * lọc hiện đúng tên; khóa lạ vẫn hiện nguyên văn.
 */
export const AUDIT_TYPE_LABELS: Record<string, string> = {
  tour: "Tour",
  service: "Dịch vụ",
  post: "Cẩm nang",
  partner: "Đối tác",
  media: "Thư viện ảnh",
  site: "Nội dung website",
  inquiry: "Yêu cầu tư vấn",
  staff: "Nhân viên",
};

export function auditTypeLabel(type: string): string {
  return AUDIT_TYPE_LABELS[type] ?? type;
}

export const AUDIT_PAGE_SIZE = 30;
const TYPE_PATTERN = /^[a-z][a-z0-9_.-]{0,39}$/i;

/** Đọc `?loai=` và `?trang=` an toàn: loại sai dạng bị bỏ, trang ngoài khoảng về 1. */
export function parseAuditParams(params: Record<string, string | string[] | undefined>): { type: string | null; page: number } {
  const rawType = typeof params.loai === "string" ? params.loai.trim() : "";
  const rawPage = typeof params.trang === "string" ? params.trang.trim() : "";
  const page = /^\d{1,5}$/.test(rawPage) ? Number(rawPage) : 1;
  return { type: TYPE_PATTERN.test(rawType) ? rawType : null, page: page >= 1 ? page : 1 };
}

/** Đường dẫn trang nhật ký với bộ lọc và số trang (bỏ tham số mặc định). */
export function auditHref({ type, page }: { type: string | null; page: number }): string {
  const query = new URLSearchParams();
  if (type) query.set("loai", type);
  if (page > 1) query.set("trang", String(page));
  const search = query.toString();
  return search ? `/admin/nhat-ky?${search}` : "/admin/nhat-ky";
}

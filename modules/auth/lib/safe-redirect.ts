/** Trang chủ quản trị, đích mặc định sau khi đăng nhập. */
export const ADMIN_HOME = "/admin";

/** Trang không cần đăng nhập: không bao giờ là đích quay lại sau khi đăng nhập. */
export const PUBLIC_ADMIN_PATHS = ["/admin/dang-nhap", "/admin/quen-mat-khau", "/admin/dat-mat-khau"] as const;

const MAX_LENGTH = 512;
const PROBE_ORIGIN = "http://noi-bo.invalid";

/** Giải mã phần trăm nhiều lớp (tối đa 3 lần) để bắt kiểu `%252F%252F`. `null` nếu chuỗi mã hóa hỏng. */
function decodeLayers(value: string): string | null {
  let current = value;
  for (let i = 0; i < 3; i++) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return null;
    }
    if (next === current) return current;
    current = next;
  }
  return current;
}

export function isPublicAdminPath(pathname: string): boolean {
  return PUBLIC_ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Đường dẫn quay lại an toàn sau khi đăng nhập (`?tiep=`). Chỉ nhận đường dẫn nội bộ trong `/admin`;
 * mọi giá trị khác (URL tuyệt đối, `//`, dấu `\`, ký tự điều khiển, `..`, mã hóa lồng nhau, trang
 * đăng nhập) đều trả về `/admin`.
 */
export function safeAdminPath(raw: unknown): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_LENGTH) return ADMIN_HOME;
  const decoded = decodeLayers(raw);
  if (decoded === null) return ADMIN_HOME;
  for (const candidate of [raw, decoded]) {
    if (!candidate.startsWith("/admin")) return ADMIN_HOME;
    if (/[\\\s\u0000-\u001f\u007f]/.test(candidate)) return ADMIN_HOME;
    if (candidate.includes("//")) return ADMIN_HOME;
    if (/(^|\/)\.\.?(\/|$|\?|#)/.test(candidate)) return ADMIN_HOME;
  }
  let url: URL;
  try {
    url = new URL(raw, `${PROBE_ORIGIN}/`);
  } catch {
    return ADMIN_HOME;
  }
  if (url.origin !== PROBE_ORIGIN) return ADMIN_HOME;
  if (url.pathname !== ADMIN_HOME && !url.pathname.startsWith(`${ADMIN_HOME}/`)) return ADMIN_HOME;
  if (isPublicAdminPath(url.pathname)) return ADMIN_HOME;
  return `${url.pathname}${url.search}`;
}

/** Trang đăng nhập, kèm `?tiep=` khi có đích quay lại khác `/admin`. */
export function loginPath(next?: string | null): string {
  const target = safeAdminPath(next);
  return target === ADMIN_HOME ? "/admin/dang-nhap" : `/admin/dang-nhap?tiep=${encodeURIComponent(target)}`;
}

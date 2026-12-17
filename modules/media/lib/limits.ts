/**
 * Giới hạn ảnh tải lên, dùng chung cho trình duyệt và server. Server Action nhận tối đa 4 MB
 * (`next.config.ts`), phần dư dành cho phần đầu `multipart/form-data`.
 */
export const MAX_UPLOAD_BYTES = 4_000_000;
export const MAX_UPLOAD_LABEL = "4 MB";

/** Cạnh dài nhất sau khi trình duyệt thu nhỏ. */
export const MAX_IMAGE_EDGE = 2400;

export const ALT_MAX_LENGTH = 300;
export const FILE_NAME_MAX_LENGTH = 200;

/** Ví dụ `850 KB`, `1,2 MB`. */
export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`;
}

/**
 * Tên tệp để hiển thị và tìm kiếm: bỏ thư mục, ký tự điều khiển, khoảng trắng thừa; đuôi theo loại
 * ảnh thật. Không bao giờ dùng làm khóa lưu trữ.
 */
export function cleanFileName(raw: string, ext: string): string {
  const base = raw
    .split(/[\\/]/)
    .pop()!
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\.[a-z0-9]{1,5}$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, FILE_NAME_MAX_LENGTH - ext.length - 1)
    .trim();
  return `${base || "anh"}.${ext}`;
}

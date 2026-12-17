/**
 * Nhận biết loại ảnh từ các byte đầu tệp. Không bao giờ tin tên tệp hay kiểu MIME trình duyệt khai
 * báo: tệp HTML hay SVG đổi đuôi thành `.jpg` vẫn bị từ chối.
 */
export type ImageKind = "jpg" | "png" | "webp";

/** Kiểu nội dung cố định theo loại ảnh (cũng là đuôi khóa trong `MEDIA_KEY_PATTERN`). */
export const IMAGE_MIME: Record<ImageKind, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const WEBP_CHUNKS = new Set(["VP8 ", "VP8L", "VP8X"]);

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

/** `null` khi không phải JPEG, PNG hay WebP. */
export function detectImageKind(bytes: Uint8Array): ImageKind | null {
  // JPEG: SOI (FF D8) rồi ngay một marker (FF xx).
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && PNG_SIGNATURE.every((value, i) => bytes[i] === value)) return "png";
  // WebP: khung RIFF, loại "WEBP", chunk đầu là VP8/VP8L/VP8X.
  if (
    bytes.length >= 16 &&
    ascii(bytes, 0, 4) === "RIFF" &&
    ascii(bytes, 8, 4) === "WEBP" &&
    WEBP_CHUNKS.has(ascii(bytes, 12, 4))
  ) {
    return "webp";
  }
  return null;
}

/** Loại ảnh từ đuôi của một khóa đã qua `MEDIA_KEY_PATTERN`. */
export function kindFromKey(key: string): ImageKind | null {
  const ext = key.slice(key.lastIndexOf(".") + 1);
  return ext === "jpg" || ext === "png" || ext === "webp" ? ext : null;
}

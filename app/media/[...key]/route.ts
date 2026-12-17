import { MEDIA_KEY_PATTERN, readLocalObject } from "@/lib/storage";
import { IMAGE_MIME, kindFromKey } from "@/modules/media/lib/detect-image";

/**
 * Ảnh tải lên khi chạy local (lưu ở `.data/uploads`). Production phục vụ ảnh từ R2 nên route này
 * luôn trả 404. Chỉ nhận khóa đúng dạng `images/<uuid>.<jpg|png|webp>`; kiểu nội dung cố định theo
 * đuôi khóa, kèm `nosniff` để trình duyệt không tự đoán thành HTML.
 */
function notFound() {
  return new Response("Không tìm thấy", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" },
  });
}

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  if (process.env.NODE_ENV === "production") return notFound();
  const { key: segments } = await params;
  const key = segments.join("/");
  const kind = MEDIA_KEY_PATTERN.test(key) ? kindFromKey(key) : null;
  if (!kind) return notFound();
  const body = await readLocalObject(key);
  if (!body) return notFound();
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": IMAGE_MIME[kind],
      "Content-Length": String(body.byteLength),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, max-age=3600",
    },
  });
}

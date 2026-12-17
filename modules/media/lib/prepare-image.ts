import { MAX_IMAGE_EDGE, MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "./limits";

/**
 * Chạy trong trình duyệt trước khi tải lên: thu nhỏ cạnh dài về tối đa 2400px rồi mã hóa lại sang
 * WebP (hoặc JPEG khi trình duyệt không mã hóa được WebP). Vẽ lại qua canvas nên mọi metadata, kể
 * cả vị trí GPS, bị bỏ.
 */
export class PrepareImageError extends Error {}

const QUALITIES = [0.86, 0.76, 0.64];

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function draw(bitmap: ImageBitmap, width: number, height: number, background?: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new PrepareImageError("Trình duyệt không xử lý được ảnh. Hãy thử trình duyệt khác.");
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

async function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  let blob: Blob | null = null;
  for (const quality of QUALITIES) {
    blob = await toBlob(canvas, type, quality);
    if (!blob || blob.type !== type) return null;
    if (blob.size <= MAX_UPLOAD_BYTES) return blob;
  }
  return blob;
}

export async function prepareImage(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PrepareImageError("Không đọc được tệp này. Hãy chọn ảnh JPEG, PNG hoặc WebP.");
  }
  try {
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    let blob = await encode(draw(bitmap, width, height), "image/webp");
    let ext = "webp";
    if (!blob) {
      // JPEG không có nền trong suốt: tô trắng để phần trong suốt không thành màu đen.
      blob = await encode(draw(bitmap, width, height, "#ffffff"), "image/jpeg");
      ext = "jpg";
    }
    if (!blob) throw new PrepareImageError("Trình duyệt không xử lý được ảnh. Hãy thử trình duyệt khác.");
    if (blob.size > MAX_UPLOAD_BYTES) throw new PrepareImageError(`Ảnh vẫn lớn hơn ${MAX_UPLOAD_LABEL} sau khi nén.`);

    const base = file.name.replace(/\.[a-z0-9]{1,5}$/i, "") || "anh";
    return new File([blob], `${base}.${ext}`, { type: blob.type });
  } finally {
    bitmap.close();
  }
}

import { type ActionResult, fail } from "@/lib/action-result";
import { uploadImage } from "@/modules/media/actions/media";
import type { MediaItem } from "@/modules/media/schemas/media";
import { PrepareImageError, prepareImage } from "./prepare-image";

/** Dùng trong Client Component: thu nhỏ, mã hóa lại rồi gọi Server Action tải lên. Không ném lỗi. */
export async function uploadImageFile(file: File): Promise<ActionResult<MediaItem>> {
  let prepared: File;
  try {
    prepared = await prepareImage(file);
  } catch (error) {
    return fail(error instanceof PrepareImageError ? error.message : "Không xử lý được ảnh này. Hãy thử ảnh khác.");
  }
  const data = new FormData();
  data.set("file", prepared);
  try {
    return await uploadImage(data);
  } catch {
    return fail("Không kết nối được máy chủ. Hãy thử lại.");
  }
}

import type { z } from "zod";

/** Lỗi theo trường, khóa là đường dẫn dạng `days.0.title`. */
export type FieldErrors = Record<string, string>;

/** Kết quả chuẩn của mọi Server Action. Lỗi dự kiến thì trả về, không ném. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; message: string; fieldErrors?: FieldErrors };

export function ok(): ActionResult<undefined>;
export function ok<T>(data: T, message?: string): ActionResult<T>;
export function ok<T>(data?: T, message?: string): ActionResult<T | undefined> {
  return { ok: true, data, message };
}

export function fail(message: string, fieldErrors?: FieldErrors): { ok: false; message: string; fieldErrors?: FieldErrors } {
  return { ok: false, message, fieldErrors };
}

/** Chuyển lỗi Zod thành `ActionResult` có lỗi từng trường (giữ lỗi đầu tiên mỗi trường). */
export function failFromZod(error: z.ZodError, message = "Vui lòng kiểm tra các ô được đánh dấu.") {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
  return fail(message, fieldErrors);
}

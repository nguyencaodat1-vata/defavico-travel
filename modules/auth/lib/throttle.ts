import { createHash } from "node:crypto";

/**
 * Khóa giới hạn theo tài khoản: băm email để Redis không lưu địa chỉ email ở dạng đọc được.
 * `scope` tách bộ đếm của từng luồng (đăng nhập, quên mật khẩu…).
 */
export function accountSubject(email: string, scope = "sign-in"): string {
  const digest = createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 32);
  return `${scope}:${digest}`;
}

/** Thông báo khi vượt giới hạn, làm tròn lên theo phút. */
export function tooManyAttemptsMessage(retryAfterSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Bạn đã thử quá nhiều lần. Hãy thử lại sau ${minutes} phút.`;
}

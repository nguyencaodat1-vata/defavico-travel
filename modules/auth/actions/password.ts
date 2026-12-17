"use server";

import { isAPIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schemas/auth.schema";
import { clientIp, consumeRateLimit } from "@/lib/security/rate-limit";
import { writeAudit } from "@/modules/audit/lib/write";
import { accountSubject, tooManyAttemptsMessage } from "@/modules/auth/lib/throttle";
import { findSetPasswordTarget } from "@/modules/auth/queries/set-password";
import { forgotPasswordSchema, resetPasswordSchema } from "@/modules/auth/schemas/auth";
import { auth } from "@/modules/auth/server";

/** Cùng một câu trả lời dù email có tài khoản hay không. */
const FORGOT_PASSWORD_MESSAGE =
  "Nếu email này có tài khoản quản trị, chúng tôi đã gửi liên kết đặt mật khẩu. Liên kết có hiệu lực trong 1 giờ.";

const INVALID_LINK = "Liên kết đã hết hạn hoặc đã được dùng. Hãy yêu cầu liên kết mới.";

/**
 * Quên mật khẩu. Việc tìm tài khoản và gửi email chạy sau khi đã trả lời (`after`), nên câu trả lời
 * và thời gian phản hồi giống nhau dù email có tồn tại hay không. Tài khoản đã khóa không nhận email.
 */
export async function requestPasswordReset(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return failFromZod(parsed.error, "Hãy nhập email hợp lệ.");
  const { email } = parsed.data;

  const requestHeaders = await headers();
  const decision = await consumeRateLimit("passwordReset", clientIp(requestHeaders));
  if (!decision.allowed) return fail(tooManyAttemptsMessage(decision.retryAfterSeconds));
  // Vượt mức theo email: chủ hộp thư đã có sẵn liên kết còn hạn, nên chỉ thôi gửi thêm.
  const perAccount = await consumeRateLimit("passwordResetAccount", accountSubject(email, "reset"));
  if (!perAccount.allowed) return ok(undefined, FORGOT_PASSWORD_MESSAGE);

  after(async () => {
    try {
      const [user] = await db.select({ active: users.active }).from(users).where(eq(users.email, email)).limit(1);
      if (!user?.active) return;
      await auth.api.requestPasswordReset({ body: { email } });
    } catch (error) {
      console.error("Không xử lý được yêu cầu quên mật khẩu:", error instanceof Error ? error.name : "lỗi không rõ");
    }
  });

  return ok(undefined, FORGOT_PASSWORD_MESSAGE);
}

/** Đặt mật khẩu từ liên kết email (nhân viên mới hoặc quên mật khẩu), xong thì về trang đăng nhập. */
export async function resetPassword(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return failFromZod(parsed.error);
  const { token, password } = parsed.data;

  const decision = await consumeRateLimit("passwordReset", `set-password:${clientIp(await headers())}`);
  if (!decision.allowed) return fail(tooManyAttemptsMessage(decision.retryAfterSeconds));

  const target = await findSetPasswordTarget(token);
  if (!target) return fail(INVALID_LINK);

  try {
    await auth.api.resetPassword({ body: { newPassword: password, token } });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    const code = typeof error.body?.code === "string" ? error.body.code : "";
    if (code === "PASSWORD_TOO_SHORT" || code === "PASSWORD_TOO_LONG") {
      return fail("Vui lòng kiểm tra các ô được đánh dấu.", { password: "Mật khẩu chưa đúng độ dài yêu cầu" });
    }
    return fail(INVALID_LINK);
  }

  await writeAudit(db, { id: target.userId, name: target.name }, {
    action: "staff.password_set",
    entityType: "staff",
    entityId: target.userId,
    summary: "Đặt mật khẩu mới qua liên kết email",
  });

  redirect("/admin/dang-nhap?thongbao=da-dat-mat-khau");
}

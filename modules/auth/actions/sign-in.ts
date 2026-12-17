"use server";

import { isAPIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { type ActionResult, fail, failFromZod } from "@/lib/action-result";
import { db } from "@/lib/db";
import { sessions } from "@/lib/db/schemas/auth.schema";
import { clientIp, consumeRateLimit } from "@/lib/security/rate-limit";
import { isKnownDevice, KNOWN_DEVICE_COOKIE, KNOWN_DEVICE_MAX_AGE, knownDeviceToken } from "@/modules/auth/lib/known-device";
import { safeAdminPath } from "@/modules/auth/lib/safe-redirect";
import { accountSubject, tooManyAttemptsMessage } from "@/modules/auth/lib/throttle";
import { signInSchema } from "@/modules/auth/schemas/auth";
import { auth } from "@/modules/auth/server";

/** Một câu cho mọi trường hợp sai: không cho biết email có tồn tại hay tài khoản có bị khóa. */
const INVALID_CREDENTIALS = "Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.";

/**
 * Đăng nhập nhân viên. Thứ tự: kiểm dữ liệu → tiêu thụ cả hai giới hạn (IP và tài khoản) → kiểm
 * mật khẩu qua Better Auth → chuyển tới `?tiep=` đã lọc. Tài khoản khóa không nhận phiên (hook
 * `session.create.before` trong `modules/auth/server.ts`); nếu vẫn lọt thì xóa ngay.
 */
export async function signIn(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return failFromZod(parsed.error, "Hãy nhập email và mật khẩu.");
  const { email, password } = parsed.data;
  const next = safeAdminPath(parsed.data.next);

  const requestHeaders = await headers();
  const cookieStore = await cookies();
  const secret = process.env.BETTER_AUTH_SECRET;
  // Thiết bị đã từng đăng nhập có bộ đếm riêng: người ngoài nhập sai không khóa được chủ tài khoản.
  const known = isKnownDevice(cookieStore.get(KNOWN_DEVICE_COOKIE)?.value, email, secret);
  const decisions = await Promise.all([
    consumeRateLimit("signIn", clientIp(requestHeaders)),
    consumeRateLimit("signInAccount", accountSubject(email, known ? "known-device" : "sign-in")),
  ]);
  for (const decision of decisions) {
    if (!decision.allowed) return fail(tooManyAttemptsMessage(decision.retryAfterSeconds));
  }

  let result: Awaited<ReturnType<typeof auth.api.signInEmail>>;
  try {
    result = await auth.api.signInEmail({ body: { email, password, rememberMe: true }, headers: requestHeaders });
  } catch (error) {
    if (isAPIError(error)) return fail(INVALID_CREDENTIALS);
    console.error("Đăng nhập lỗi:", error instanceof Error ? error.name : "lỗi không rõ");
    return fail("Không đăng nhập được lúc này. Hãy thử lại sau ít phút.");
  }

  if (!result.user.active) {
    await db.delete(sessions).where(eq(sessions.token, result.token));
    const { authCookies } = await auth.$context;
    cookieStore.delete(authCookies.sessionToken.name);
    return fail(INVALID_CREDENTIALS);
  }

  if (secret) {
    cookieStore.set(KNOWN_DEVICE_COOKIE, knownDeviceToken(email, secret), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.BETTER_AUTH_URL?.startsWith("https://") ?? false,
      path: "/admin",
      maxAge: KNOWN_DEVICE_MAX_AGE,
    });
  }

  redirect(next);
}

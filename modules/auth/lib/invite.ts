import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, like, ne } from "drizzle-orm";
import { type DbClient, db } from "@/lib/db";
import { verifications } from "@/lib/db/schemas/auth.schema";
import { INVITE_TOKEN_TTL_SECONDS, sendSetPasswordEmail } from "@/modules/auth/emails/send-set-password-email";
import { RESET_IDENTIFIER_PREFIX } from "@/modules/auth/queries/set-password";
import { auth } from "@/modules/auth/server";

/** Xóa mọi liên kết đặt mật khẩu chưa dùng của một nhân viên (ví dụ khi khóa tài khoản). */
export async function revokeSetPasswordLinks(client: DbClient, userId: string): Promise<void> {
  await client
    .delete(verifications)
    .where(and(like(verifications.identifier, `${RESET_IDENTIFIER_PREFIX}%`), eq(verifications.value, userId)));
}

/**
 * Tạo liên kết đặt mật khẩu (2 ngày) rồi gửi email cho nhân viên. Gửi được thì hủy các liên kết cũ;
 * không gửi được thì bỏ liên kết mới, giữ liên kết cũ, và trả `false` để giao diện báo rõ. Tài khoản
 * không bị ảnh hưởng.
 *
 * Không dùng `auth.api.requestPasswordReset` ở đây vì hàm đó nuốt lỗi gửi email.
 */
export async function sendInviteEmail(user: { id: string; name: string; email: string }): Promise<boolean> {
  const token = randomBytes(24).toString("base64url");
  const identifier = `${RESET_IDENTIFIER_PREFIX}${token}`;
  const { internalAdapter } = await auth.$context;
  await internalAdapter.createVerificationValue({
    identifier,
    value: user.id,
    expiresAt: new Date(Date.now() + INVITE_TOKEN_TTL_SECONDS * 1000),
  });
  try {
    await sendSetPasswordEmail({ user, token, kind: "invite" });
  } catch (error) {
    await db.delete(verifications).where(eq(verifications.identifier, identifier));
    // Không ghi địa chỉ email vào log.
    console.error("Không gửi được email đặt mật khẩu:", error instanceof Error ? error.message : "lỗi không rõ");
    return false;
  }
  await db
    .delete(verifications)
    .where(
      and(
        like(verifications.identifier, `${RESET_IDENTIFIER_PREFIX}%`),
        eq(verifications.value, user.id),
        ne(verifications.identifier, identifier),
      ),
    );
  return true;
}

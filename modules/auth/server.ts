import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { accounts, sessions, users, verifications } from "@/lib/db/schemas/auth.schema";
import { RESET_TOKEN_TTL_SECONDS, sendSetPasswordEmail } from "@/modules/auth/emails/send-set-password-email";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/lib/password-policy";

export { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH };

/**
 * Better Auth cho nhân viên. KHÔNG mở route HTTP `/api/auth/*`: mọi luồng đi qua Server Action
 * bằng `auth.api.*`, nên không có đường đăng ký hay đổi vai trò nào từ bên ngoài. Vì vậy Server
 * Action phải tự giới hạn số lần thử (`lib/security/rate-limit.ts`).
 *
 * Không bật `cookieCache`: khóa tài khoản hay thu hồi phiên có hiệu lực ngay ở request kế tiếp.
 *
 * Cookie phiên: `httpOnly`, `SameSite=Lax`; `Secure` (kèm tiền tố `__Secure-`) khi `BETTER_AUTH_URL`
 * là `https://` (Better Auth tự suy ra từ địa chỉ gốc).
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema: { users, sessions, accounts, verifications },
  }),
  advanced: {
    database: { generateId: false },
    cookiePrefix: "defavico",
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
  },
  user: {
    additionalFields: {
      role: { type: "string", input: false, required: true },
      active: { type: "boolean", input: false, required: true },
    },
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    resetPasswordTokenExpiresIn: RESET_TOKEN_TTL_SECONDS,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }) => {
      await sendSetPasswordEmail({ user, token, kind: "reset" });
    },
  },
  session: { expiresIn: 7 * 24 * 60 * 60, updateAge: 24 * 60 * 60 },
  databaseHooks: {
    session: {
      create: {
        /**
         * Tài khoản đã khóa không bao giờ nhận phiên mới. Mật khẩu vẫn được kiểm trước bước này nên
         * thời gian phản hồi không cho biết tài khoản có bị khóa hay không.
         */
        before: async (session) => {
          const [owner] = await db
            .select({ active: users.active })
            .from(users)
            .where(eq(users.id, session.userId))
            .limit(1);
          if (!owner?.active) return false;
        },
      },
    },
  },
  telemetry: { enabled: false },
  plugins: [nextCookies()],
});

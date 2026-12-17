import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schemas/auth.schema";
import { auth } from "@/modules/auth/server";

/** Tiền tố Better Auth dùng cho token đặt lại mật khẩu trong bảng `verifications`. */
export const RESET_IDENTIFIER_PREFIX = "reset-password:";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chủ của một liên kết đặt mật khẩu còn hạn, `null` nếu token sai, hết hạn hoặc đã dùng. */
export async function findSetPasswordTarget(token: string): Promise<{ userId: string; name: string; email: string } | null> {
  if (!token || token.length > 256) return null;
  const { internalAdapter } = await auth.$context;
  const verification = await internalAdapter.findVerificationValue(`${RESET_IDENTIFIER_PREFIX}${token}`);
  if (!verification || verification.expiresAt < new Date() || !UUID.test(verification.value)) return null;
  const [user] = await db
    .select({ userId: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, verification.value))
    .limit(1);
  return user ?? null;
}

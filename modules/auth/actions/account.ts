"use server";

import { isAPIError } from "better-auth/api";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { db } from "@/lib/db";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { writeAudit } from "@/modules/audit/lib/write";
import { FORBIDDEN_MESSAGE, getViewer } from "@/modules/auth/lib/session";
import { tooManyAttemptsMessage } from "@/modules/auth/lib/throttle";
import { type ChangePasswordInput, changePasswordSchema } from "@/modules/auth/schemas/auth";
import { auth } from "@/modules/auth/server";

/** Đổi mật khẩu của chính mình; có thể đăng xuất mọi thiết bị khác cùng lúc. */
export async function changePassword(input: ChangePasswordInput): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { currentPassword, password, signOutOthers } = parsed.data;

  const decision = await consumeRateLimit("changePassword", viewer.id);
  if (!decision.allowed) return fail(tooManyAttemptsMessage(decision.retryAfterSeconds));

  try {
    await auth.api.changePassword({
      body: { currentPassword, newPassword: password, revokeOtherSessions: signOutOthers },
      headers: await headers(),
    });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    if (error.body?.code === "INVALID_PASSWORD") {
      return fail("Vui lòng kiểm tra các ô được đánh dấu.", { currentPassword: "Mật khẩu hiện tại không đúng" });
    }
    return fail("Không đổi được mật khẩu. Hãy tải lại trang rồi thử lại.");
  }

  await writeAudit(db, viewer, {
    action: "staff.password_change",
    entityType: "staff",
    entityId: viewer.id,
    summary: signOutOthers ? "Đổi mật khẩu và đăng xuất các thiết bị khác" : "Đổi mật khẩu",
  });
  refresh();
  return ok(undefined, signOutOthers ? "Đã đổi mật khẩu và đăng xuất các thiết bị khác." : "Đã đổi mật khẩu.");
}

/** Đăng xuất mọi phiên khác của chính mình, giữ phiên hiện tại. */
export async function signOutOtherSessions(): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  try {
    await auth.api.revokeOtherSessions({ headers: await headers() });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    return fail("Không đăng xuất được các thiết bị khác. Hãy tải lại trang rồi thử lại.");
  }
  await writeAudit(db, viewer, {
    action: "staff.sessions_revoke",
    entityType: "staff",
    entityId: viewer.id,
    summary: "Đăng xuất khỏi các thiết bị khác",
  });
  refresh();
  return ok(undefined, "Đã đăng xuất khỏi các thiết bị khác.");
}

/** Đăng xuất phiên hiện tại rồi về trang đăng nhập. */
export async function signOut(): Promise<void> {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    if (!isAPIError(error)) throw error;
  }
  redirect("/admin/dang-nhap");
}

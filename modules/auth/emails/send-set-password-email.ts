import "server-only";
import { sendEmail } from "@/lib/email/mailer";
import { absoluteUrl } from "@/lib/site/url";
import { ResetPasswordEmail } from "./reset-password-email";

/** Liên kết quên mật khẩu sống 1 giờ. */
export const RESET_TOKEN_TTL_SECONDS = 60 * 60;
/** Liên kết cho nhân viên mới sống 2 ngày: người mới thường không mở email ngay. */
export const INVITE_TOKEN_TTL_SECONDS = 2 * 24 * 60 * 60;

/** Trang đặt mật khẩu cho một token. */
export function setPasswordUrl(token: string): string {
  return absoluteUrl(`/admin/dat-mat-khau?token=${encodeURIComponent(token)}`);
}

/** Gửi email đặt mật khẩu. Ném lỗi khi nhà cung cấp email từ chối hoặc chưa cấu hình. */
export async function sendSetPasswordEmail(input: {
  user: { name: string; email: string };
  token: string;
  kind: "invite" | "reset";
}): Promise<void> {
  const invite = input.kind === "invite";
  await sendEmail({
    to: input.user.email,
    subject: invite ? "Tài khoản quản trị Defavico Travel" : "Đặt mật khẩu quản trị Defavico Travel",
    react: ResetPasswordEmail({
      name: input.user.name,
      url: setPasswordUrl(input.token),
      kind: input.kind,
      validity: invite ? "2 ngày" : "1 giờ",
    }),
  });
}

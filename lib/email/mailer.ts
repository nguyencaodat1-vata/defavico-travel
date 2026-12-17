import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactElement } from "react";
import { Resend } from "resend";

export class MailerError extends Error {
  override name = "MailerError";
}

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  react: ReactElement;
  replyTo?: string;
  /** Chống gửi trùng khi thử lại (Resend giữ 24 giờ). */
  idempotencyKey?: string;
};

/**
 * Gửi một email, trả id của nhà cung cấp. Không có `RESEND_API_KEY`: ngoài production thì ghi vào
 * `.data/mail` để kiểm thử; ở production thì ném `MailerError`. Không log địa chỉ email.
 */
export async function sendEmail(input: SendEmailInput): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") throw new MailerError("Chưa cấu hình RESEND_API_KEY.");
    const { render } = await import("@react-email/components");
    const dir = join(process.cwd(), ".data", "mail");
    await mkdir(dir, { recursive: true });
    const name = `${input.idempotencyKey ?? crypto.randomUUID()}.html`;
    await writeFile(join(dir, name), `<!-- to: ${[input.to].flat().join(", ")} | ${input.subject} -->\n${await render(input.react)}`);
    return null;
  }
  const from = process.env.EMAIL_FROM;
  if (!from) throw new MailerError("Chưa cấu hình EMAIL_FROM.");
  const { data, error } = await new Resend(apiKey).emails.send(
    { from, to: input.to, subject: input.subject, react: input.react, replyTo: input.replyTo },
    input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined,
  );
  if (error) throw new MailerError(`Resend từ chối: ${error.name}`);
  return data?.id ?? null;
}

import "server-only";
import { and, asc, eq, inArray, lt, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { emailOutbox } from "@/lib/db/schemas/inquiry.schema";
import { siteSections } from "@/lib/db/schemas/site.schema";
import { MailerError, sendEmail } from "@/lib/email/mailer";
import { absoluteUrl } from "@/lib/site/url";
import { CustomerConfirmationEmail } from "@/modules/inquiries/emails/customer-confirmation";
import type { InquiryEmailData } from "@/modules/inquiries/emails/details";
import { SalesNotificationEmail } from "@/modules/inquiries/emails/sales-notification";
import { EMAIL_MAX_ATTEMPTS, type EmailRecipient } from "@/modules/inquiries/lib/labels";
import { SECTION_SCHEMAS } from "@/modules/site-content/schemas/sections";

/**
 * Hàng đợi email của yêu cầu tư vấn (`email_outbox`). Một dòng = một email (khách hoặc bán hàng).
 *
 * Nhận việc: một câu `UPDATE … WHERE id IN (SELECT … FOR UPDATE SKIP LOCKED)` tăng `attempts` và
 * đặt `updated_at = now()`. Hai tiến trình chạy cùng lúc không bao giờ nhận cùng một dòng, và dòng
 * vừa nhận không khớp điều kiện "cũ hơn 2 phút" của cron nên không bị gửi chồng trong lúc gửi.
 * Khóa chống trùng gửi cho nhà cung cấp là id của dòng: lần thử lại sau sự cố (đã gửi nhưng chưa kịp
 * ghi "đã gửi") không tạo email thứ hai.
 */

/** Cron chỉ thử lại dòng đứng yên lâu hơn khoảng này. */
export const RETRY_DELAY_SQL = sql`interval '2 minutes'`;
const BATCH_SIZE = 25;

type Claimed = { id: string; inquiryId: string; recipient: EmailRecipient; attempts: number };

async function claim(condition: SQL | undefined, limit: number): Promise<Claimed[]> {
  const due = db
    .select({ id: emailOutbox.id })
    .from(emailOutbox)
    .where(condition)
    .orderBy(asc(emailOutbox.createdAt))
    .limit(limit)
    .for("update", { skipLocked: true });
  return db
    .update(emailOutbox)
    .set({ attempts: sql`${emailOutbox.attempts} + 1`, updatedAt: sql`now()` })
    .where(inArray(emailOutbox.id, due))
    .returning({ id: emailOutbox.id, inquiryId: emailOutbox.inquiryId, recipient: emailOutbox.recipient, attempts: emailOutbox.attempts });
}

const emailList = z.array(z.email());

/** `SALES_EMAIL`: một hoặc nhiều địa chỉ, cách nhau bằng dấu phẩy. */
export function salesRecipients(raw: string | undefined = process.env.SALES_EMAIL): string[] {
  const list = (raw ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const parsed = emailList.safeParse(list);
  return parsed.success ? parsed.data : [];
}

async function readOffice(): Promise<{ email: string; phone: string } | null> {
  const [row] = await db.select({ data: siteSections.data }).from(siteSections).where(eq(siteSections.key, "contact")).limit(1);
  const parsed = SECTION_SCHEMAS.contact.safeParse(row?.data);
  return parsed.success ? { email: parsed.data.email, phone: parsed.data.phone } : null;
}

/** Lỗi ngắn để lưu, không bao giờ chứa địa chỉ email hay dữ liệu khách. */
function shortError(error: unknown): string {
  if (error instanceof MailerError) return error.message.slice(0, 200);
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return "Hết thời gian chờ nhà cung cấp email.";
  return "Lỗi không xác định khi gửi email.";
}

function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

async function send(row: Claimed, data: InquiryEmailData): Promise<string | null> {
  const idempotencyKey = `inquiry-email-${row.id}`;
  if (row.recipient === "customer") {
    if (!data.email) throw new MailerError("Khách không để lại email.");
    const office = await readOffice();
    return sendEmail({
      to: data.email,
      subject: `Defavico Travel đã nhận yêu cầu ${data.reference}`,
      react: CustomerConfirmationEmail({ data, office }),
      replyTo: office?.email,
      idempotencyKey,
    });
  }
  const to = salesRecipients();
  if (to.length === 0) throw new MailerError("Chưa cấu hình SALES_EMAIL.");
  return sendEmail({
    to,
    subject: oneLine(`Yêu cầu tư vấn mới ${data.reference}: ${data.subject}`),
    react: SalesNotificationEmail({ data, adminUrl: absoluteUrl(`/admin/yeu-cau/${data.id}`) }),
    replyTo: data.email ?? undefined,
    idempotencyKey,
  });
}

async function deliver(row: Claimed): Promise<"sent" | "failed" | "skipped"> {
  const data = await db.query.inquiries.findFirst({
    where: { id: row.inquiryId },
    columns: {
      id: true, reference: true, kind: true, subject: true, fullName: true, email: true, phone: true, partySize: true,
      destination: true, departureDate: true, returnDate: true, notes: true, createdAt: true,
    },
  });
  // Yêu cầu vừa bị xóa: dòng hàng đợi đã xóa theo (cascade).
  if (!data) return "skipped";
  try {
    const providerId = await send(row, data);
    await db
      .update(emailOutbox)
      .set({ state: "sent", sentAt: sql`now()`, providerId, lastError: null, updatedAt: sql`now()` })
      .where(eq(emailOutbox.id, row.id));
    return "sent";
  } catch (error) {
    await db
      .update(emailOutbox)
      .set({ state: "failed", lastError: shortError(error), updatedAt: sql`now()` })
      .where(eq(emailOutbox.id, row.id));
    return "failed";
  }
}

export type OutboxRun = { claimed: number; sent: number; failed: number };

async function run(rows: Claimed[]): Promise<OutboxRun> {
  const result: OutboxRun = { claimed: rows.length, sent: 0, failed: 0 };
  for (const row of rows) {
    const outcome = await deliver(row);
    if (outcome === "sent") result.sent++;
    if (outcome === "failed") result.failed++;
  }
  return result;
}

/** Gửi ngay các email mới của một yêu cầu (gọi trong `after()` sau khi khách gửi hoặc bấm "Gửi lại"). */
export async function deliverInquiryEmails(inquiryId: string): Promise<OutboxRun> {
  const rows = await claim(and(eq(emailOutbox.inquiryId, inquiryId), eq(emailOutbox.state, "pending"), eq(emailOutbox.attempts, 0)), 2);
  return run(rows);
}

/** Cron: thử lại dòng đang chờ hoặc lỗi, còn lượt, đứng yên quá 2 phút. */
export async function processDueEmails(): Promise<OutboxRun> {
  const rows = await claim(
    and(
      inArray(emailOutbox.state, ["pending", "failed"]),
      lt(emailOutbox.attempts, EMAIL_MAX_ATTEMPTS),
      lt(emailOutbox.updatedAt, sql`now() - ${RETRY_DELAY_SQL}`),
    ),
    BATCH_SIZE,
  );
  return run(rows);
}

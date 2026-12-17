"use server";

import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { db } from "@/lib/db";
import { services, tours } from "@/lib/db/schemas/catalog.schema";
import { emailOutbox, type InquiryKind, inquiries, inquiryEvents } from "@/lib/db/schemas/inquiry.schema";
import { clientIp, consumeRateLimit } from "@/lib/security/rate-limit";
import { logSafely, uniqueViolation } from "@/modules/inquiries/lib/errors";
import { checkFormToken } from "@/modules/inquiries/lib/form-token";
import { deliverInquiryEmails } from "@/modules/inquiries/lib/outbox";
import { generateReference } from "@/modules/inquiries/lib/reference";
import { CUSTOM_SUBJECT, type EmailRecipient } from "@/modules/inquiries/lib/labels";
import { FORM_RETRY_MESSAGE, type InquiryInput, type InquirySubmission, inquirySchema } from "@/modules/inquiries/schemas/inquiry";

const KEY_CONFLICT = "Yêu cầu này đã được gửi với nội dung khác. Hãy tải lại trang rồi gửi lại.";
const SYSTEM_ERROR = "Chưa gửi được yêu cầu do lỗi hệ thống. Vui lòng thử lại sau ít phút hoặc gọi điện cho Defavico.";
const TOUR_GONE = "Tour này hiện không còn nhận yêu cầu. Bạn có thể bỏ chọn tour và gửi yêu cầu thiết kế riêng.";
const SERVICE_GONE = "Dịch vụ này hiện không còn hiển thị. Bạn có thể bỏ chọn và gửi yêu cầu chung.";

/** IP chỉ dùng làm khóa đếm, băm để Redis không giữ địa chỉ IP của khách. */
function ipSubject(ip: string): string {
  return createHash("sha256").update(`inquiry:${ip}`).digest("hex").slice(0, 32);
}

function minutes(seconds: number): number {
  return Math.max(1, Math.ceil(seconds / 60));
}

type Existing = {
  reference: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  partySize: number;
  destination: string;
  departureDate: string | null;
  returnDate: string | null;
  notes: string;
  tour: { slug: string } | null;
  service: { slug: string } | null;
  emails: { recipient: EmailRecipient }[];
};

async function findByRequestKey(requestKey: string): Promise<Existing | null> {
  const row = await db.query.inquiries.findFirst({
    where: { requestKey },
    columns: {
      reference: true, fullName: true, email: true, phone: true, partySize: true, destination: true,
      departureDate: true, returnDate: true, notes: true,
    },
    with: { tour: { columns: { slug: true } }, service: { columns: { slug: true } }, emails: { columns: { recipient: true } } },
  });
  return row ?? null;
}

/** Gửi lại cùng khóa chỉ được nhận lại mã khi nội dung giống hệt lần đầu. */
function sameRequest(row: Existing, input: InquiryInput): boolean {
  return (
    row.fullName === input.fullName &&
    row.email === input.email &&
    row.phone === input.phone &&
    row.partySize === input.partySize &&
    row.destination === input.destination &&
    row.departureDate === input.departureDate &&
    row.returnDate === input.returnDate &&
    row.notes === input.notes &&
    (row.tour?.slug ?? null) === input.tourSlug &&
    (row.service?.slug ?? null) === input.serviceSlug
  );
}

/** `confirmationEmail`: có email xác nhận cho khách trong hàng đợi, để màn hình cảm ơn không hứa sai. */
type InquiryReceipt = { reference: string; confirmationEmail: boolean };

function replyForExisting(row: Existing, input: InquiryInput): ActionResult<InquiryReceipt> {
  return sameRequest(row, input) ? ok({ reference: row.reference, confirmationEmail: row.emails.some((e) => e.recipient === "customer") }) : fail(KEY_CONFLICT);
}

type Subject = { kind: InquiryKind; tourId: string | null; serviceId: string | null; subject: string };

/** Tour/dịch vụ lấy từ cơ sở dữ liệu, chỉ mục đang hiển thị; không tin tên do trình duyệt gửi. */
async function resolveSubject(input: InquiryInput): Promise<Subject | { error: string; field: string }> {
  if (input.tourSlug) {
    const [tour] = await db
      .select({ id: tours.id, name: tours.name })
      .from(tours)
      .where(and(eq(tours.slug, input.tourSlug), eq(tours.status, "published")))
      .limit(1);
    return tour ? { kind: "tour", tourId: tour.id, serviceId: null, subject: tour.name } : { error: TOUR_GONE, field: "tourSlug" };
  }
  if (input.serviceSlug) {
    const [service] = await db
      .select({ id: services.id, title: services.title })
      .from(services)
      .where(and(eq(services.slug, input.serviceSlug), eq(services.status, "published")))
      .limit(1);
    return service
      ? { kind: "service", tourId: null, serviceId: service.id, subject: service.title }
      : { error: SERVICE_GONE, field: "serviceSlug" };
  }
  return { kind: "custom", tourId: null, serviceId: null, subject: CUSTOM_SUBJECT };
}

async function insertInquiry(input: InquiryInput, subject: Subject, reference: string, recipients: EmailRecipient[]): Promise<string> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(inquiries)
      .values({
        reference,
        requestKey: input.requestKey,
        kind: subject.kind,
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        partySize: input.partySize,
        destination: input.destination,
        departureDate: input.departureDate,
        returnDate: input.returnDate,
        notes: input.notes,
        tourId: subject.tourId,
        serviceId: subject.serviceId,
        subject: subject.subject,
        consentAt: sql`now()`,
      })
      .returning({ id: inquiries.id });
    const id = row!.id;
    await tx.insert(inquiryEvents).values({ inquiryId: id, type: "created", toStatus: "new", authorName: "Website" });
    if (recipients.length) await tx.insert(emailOutbox).values(recipients.map((recipient) => ({ inquiryId: id, recipient })));
    return id;
  });
}

/**
 * Email cần gửi cho yêu cầu này. Cao điểm bất thường: lưu yêu cầu, không gửi email. Một địa chỉ chỉ
 * nhận vài email xác nhận mỗi ngày, vì người gửi có thể điền địa chỉ của người khác.
 */
async function emailRecipients(email: string | null): Promise<EmailRecipient[]> {
  const global = await consumeRateLimit("inquiryEmailGlobal", "all");
  if (!global.allowed) return [];
  if (!email) return ["sales"];
  const digest = createHash("sha256").update(`confirmation:${email.toLowerCase()}`).digest("hex").slice(0, 32);
  const confirmation = await consumeRateLimit("inquiryConfirmation", digest);
  return confirmation.allowed ? ["customer", "sales"] : ["sales"];
}

/**
 * Khách gửi yêu cầu tư vấn từ `/tu-van`. Thứ tự: ô bẫy và vé form (chặn lặng lẽ) → Zod → khóa gửi
 * đã dùng chưa → giới hạn theo IP và toàn website → tour/dịch vụ đang hiển thị → một transaction
 * (yêu cầu + sự kiện "created" + hàng đợi email) → gửi email trong `after()`. Chỉ trả mã yêu cầu,
 * không bao giờ trả dữ liệu của yêu cầu nào khác.
 */
export async function submitInquiry(submission: InquirySubmission): Promise<ActionResult<InquiryReceipt>> {
  const raw: Partial<InquirySubmission> = typeof submission === "object" && submission !== null ? submission : {};

  // Ô bẫy có chữ: báo thành công giả, không ghi gì.
  if (typeof raw.website !== "string" || raw.website.trim() !== "") return ok({ reference: generateReference(), confirmationEmail: false });
  if (checkFormToken(raw.formToken) !== "ok") return fail(FORM_RETRY_MESSAGE);

  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) return failFromZod(parsed.error);
  const input = parsed.data;

  try {
    const existing = await findByRequestKey(input.requestKey);
    if (existing) return replyForExisting(existing, input);

    const ip = clientIp(await headers());
    const perIp = await consumeRateLimit("inquiry", ipSubject(ip));
    if (!perIp.allowed) {
      return fail(`Bạn đã gửi khá nhiều yêu cầu. Vui lòng thử lại sau ${minutes(perIp.retryAfterSeconds)} phút hoặc gọi điện cho Defavico.`);
    }
    const site = await consumeRateLimit("inquiryGlobal", "all");
    if (!site.allowed) return fail("Hệ thống đang nhận quá nhiều yêu cầu. Vui lòng thử lại sau ít phút hoặc gọi điện cho Defavico.");

    const subject = await resolveSubject(input);
    if ("error" in subject) return fail(subject.error, { [subject.field]: subject.error });

    const recipients = await emailRecipients(input.email);
    for (let attempt = 0; attempt < 4; attempt++) {
      const reference = generateReference();
      try {
        const id = await insertInquiry(input, subject, reference, recipients);
        after(() => deliverInquiryEmails(id).catch((error: unknown) => logSafely("gửi email sau khi tiếp nhận", error)));
        return ok({ reference, confirmationEmail: recipients.includes("customer") });
      } catch (error) {
        const constraint = uniqueViolation(error);
        if (constraint === "inquiries_reference_key") continue;
        if (constraint === "inquiries_request_key_key") {
          // Hai lần gửi cùng khóa chạy song song: lần sau nhận lại mã của lần trước.
          const winner = await findByRequestKey(input.requestKey);
          if (winner) return replyForExisting(winner, input);
        }
        throw error;
      }
    }
    logSafely("tạo mã yêu cầu", new Error("Trùng mã yêu cầu nhiều lần"));
    return fail(SYSTEM_ERROR);
  } catch (error) {
    logSafely("tiếp nhận yêu cầu", error);
    return fail(SYSTEM_ERROR);
  }
}

import { z } from "zod";
import { isIsoDate, parisToday } from "@/modules/inquiries/lib/dates";
import { normalizePhone } from "@/modules/inquiries/lib/phone";

/**
 * Form yêu cầu tư vấn. Cùng một schema chạy ở trình duyệt (báo lỗi ngay) và trong Server Action
 * (nguồn sự thật). Đầu vào là chuỗi như ô nhập; đầu ra đã chuẩn hóa (số điện thoại, ngày, `null`).
 */
export const INQUIRY_LIMITS = {
  fullNameMin: 2,
  fullName: 120,
  email: 254,
  phone: 40,
  destination: 200,
  notes: 2000,
  partyMin: 1,
  partyMax: 10_000,
  slug: 220,
} as const;

export const INQUIRY_MESSAGES = {
  fullName: "Nhập họ và tên của bạn.",
  fullNameMax: `Họ và tên tối đa ${INQUIRY_LIMITS.fullName} ký tự.`,
  email: "Kiểm tra lại địa chỉ email.",
  phone: "Nhập số điện thoại có từ 7 đến 15 chữ số.",
  contact: "Điền email hoặc số điện thoại để chúng tôi liên hệ lại.",
  partySize: "Nhập số khách từ 1 đến 10.000 người.",
  destination: `Điểm đến tối đa ${INQUIRY_LIMITS.destination} ký tự.`,
  date: "Chọn một ngày hợp lệ.",
  departurePast: "Chọn ngày đi từ hôm nay trở đi.",
  returnPast: "Chọn ngày về từ hôm nay trở đi.",
  returnBeforeDeparture: "Ngày về phải từ ngày đi trở đi.",
  notes: "Nội dung tối đa 2.000 ký tự.",
  consent: "Cần đồng ý để Defavico tiếp nhận và liên hệ về yêu cầu này.",
  subject: "Tour hoặc dịch vụ không hợp lệ.",
  requestKey: "Phiên gửi không hợp lệ. Hãy tải lại trang.",
} as const;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Một dòng chữ: bỏ khoảng trắng thừa và xuống dòng, chuẩn Unicode NFC. */
const singleLine = (max: number, message: string) =>
  z
    .string()
    .transform((v) => v.normalize("NFC").replace(CONTROL, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max, message));

const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || isIsoDate(v), INQUIRY_MESSAGES.date)
  .transform((v) => v || null);

const optionalSlug = z
  .string()
  .trim()
  .max(INQUIRY_LIMITS.slug, INQUIRY_MESSAGES.subject)
  .refine((v) => v === "" || SLUG.test(v), INQUIRY_MESSAGES.subject)
  .transform((v) => v || null);

/** Chỉ chạy kiểm tra liên trường khi các trường liên quan đã hợp lệ, để mọi lỗi hiện cùng lúc. */
const whenValid =
  (...keys: string[]) =>
  (payload: z.core.ParsePayload) =>
    !payload.issues.some((issue) => keys.includes(String(issue.path?.[0])));

/** `today` trả về hôm nay ở Paris; truyền vào khi kiểm thử. */
export function buildInquirySchema(today: () => string = () => parisToday()) {
  return z
    .object({
      requestKey: z.uuid(INQUIRY_MESSAGES.requestKey),
      tourSlug: optionalSlug,
      serviceSlug: optionalSlug,
      fullName: singleLine(INQUIRY_LIMITS.fullName, INQUIRY_MESSAGES.fullNameMax).pipe(
        z.string().min(INQUIRY_LIMITS.fullNameMin, INQUIRY_MESSAGES.fullName),
      ),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .max(INQUIRY_LIMITS.email, INQUIRY_MESSAGES.email)
        .refine((v) => v === "" || z.email().safeParse(v).success, INQUIRY_MESSAGES.email)
        .transform((v) => v || null),
      phone: z
        .string()
        .max(INQUIRY_LIMITS.phone, INQUIRY_MESSAGES.phone)
        .refine((v) => v.trim() === "" || normalizePhone(v) !== null, INQUIRY_MESSAGES.phone)
        .transform((v) => (v.trim() === "" ? null : normalizePhone(v))),
      partySize: z
        .string()
        .trim()
        .regex(/^\d{1,5}$/, INQUIRY_MESSAGES.partySize)
        .transform(Number)
        .refine((n) => n >= INQUIRY_LIMITS.partyMin && n <= INQUIRY_LIMITS.partyMax, INQUIRY_MESSAGES.partySize),
      destination: singleLine(INQUIRY_LIMITS.destination, INQUIRY_MESSAGES.destination),
      departureDate: optionalDate,
      returnDate: optionalDate,
      notes: z
        .string()
        .transform((v) => v.normalize("NFC").replace(/\r\n?/g, "\n").replace(CONTROL, "").trim())
        .pipe(z.string().max(INQUIRY_LIMITS.notes, INQUIRY_MESSAGES.notes)),
      consent: z.boolean(INQUIRY_MESSAGES.consent).refine((v) => v, INQUIRY_MESSAGES.consent),
    })
    .refine((v) => v.email !== null || v.phone !== null, {
      path: ["email"],
      message: INQUIRY_MESSAGES.contact,
      when: whenValid("email", "phone"),
    })
    .refine((v) => v.departureDate === null || v.departureDate >= today(), {
      path: ["departureDate"],
      message: INQUIRY_MESSAGES.departurePast,
      when: whenValid("departureDate"),
    })
    .refine((v) => v.returnDate === null || v.departureDate === null || v.returnDate >= v.departureDate, {
      path: ["returnDate"],
      message: INQUIRY_MESSAGES.returnBeforeDeparture,
      when: whenValid("departureDate", "returnDate"),
    })
    .refine((v) => v.returnDate === null || v.returnDate >= today(), {
      path: ["returnDate"],
      message: INQUIRY_MESSAGES.returnPast,
      when: whenValid("returnDate"),
    })
    .refine((v) => v.tourSlug === null || v.serviceSlug === null, {
      path: ["tourSlug"],
      message: INQUIRY_MESSAGES.subject,
      when: whenValid("tourSlug", "serviceSlug"),
    });
}

export const inquirySchema = buildInquirySchema();

/** Giá trị form như người dùng nhập. */
export type InquiryFormValues = z.input<typeof inquirySchema>;
/** Dữ liệu đã kiểm và chuẩn hóa. */
export type InquiryInput = z.output<typeof inquirySchema>;

/** Gói gửi lên Server Action: giá trị form, ô bẫy (`website`, người thật để trống) và vé form. */
export type InquirySubmission = InquiryFormValues & { website: string; formToken: string };

/** Lỗi trả về khi bị chặn vì gửi quá nhanh hoặc vé form không hợp lệ; client tải lại vé rồi cho gửi lại. */
export const FORM_RETRY_MESSAGE = "Chưa gửi được yêu cầu. Vui lòng bấm gửi lại.";

/** Thứ tự các ô trên form, để đưa con trỏ tới ô lỗi đầu tiên. */
export const INQUIRY_FIELD_ORDER = [
  "destination",
  "departureDate",
  "returnDate",
  "partySize",
  "notes",
  "fullName",
  "email",
  "phone",
  "consent",
] as const;
export type InquiryField = (typeof INQUIRY_FIELD_ORDER)[number];

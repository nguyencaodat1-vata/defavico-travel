/**
 * Nhãn và hằng số dùng chung cho luồng yêu cầu tư vấn (an toàn cho client: không import Drizzle).
 * Trạng thái và loại yêu cầu nằm ở `status.ts`.
 */

/** Chủ đề lưu cho yêu cầu không gắn tour hay dịch vụ (khách tự thiết kế chuyến đi). */
export const CUSTOM_SUBJECT = "Chuyến đi thiết kế riêng";

export type EmailRecipient = "customer" | "sales";
export type EmailState = "pending" | "sent" | "failed";

export const EMAIL_RECIPIENT_LABELS: Record<EmailRecipient, string> = {
  customer: "Email xác nhận cho khách",
  sales: "Email báo bộ phận bán hàng",
};

export const EMAIL_STATE_LABELS: Record<EmailState, string> = {
  pending: "Đang chờ gửi",
  sent: "Đã gửi",
  failed: "Chưa gửi được",
};

/** Số lần gửi tự động tối đa cho mỗi email. */
export const EMAIL_MAX_ATTEMPTS = 5;

/** Độ dài tối đa của ghi chú nội bộ và ghi chú khi đổi trạng thái. */
export const NOTE_MAX_LENGTH = 2000;

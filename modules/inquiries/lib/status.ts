import type { InquiryKind, InquiryStatus } from "@/lib/db/schemas/inquiry.schema";

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: "Mới tiếp nhận",
  in_progress: "Đang tư vấn",
  won: "Đã chốt",
  cancelled: "Đã hủy",
};

export const INQUIRY_STATUSES = Object.keys(INQUIRY_STATUS_LABELS) as InquiryStatus[];

export const INQUIRY_KIND_LABELS: Record<InquiryKind, string> = {
  tour: "Tour",
  service: "Dịch vụ",
  custom: "Thiết kế riêng",
};

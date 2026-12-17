import type { StaffRole } from "@/lib/db/schemas/auth.schema";

/** Mô tả ngắn quyền của mỗi vai trò, khớp với `modules/auth/lib/permissions.ts`. */
export const ROLE_DESCRIPTIONS: Record<StaffRole, string> = {
  admin: "Toàn quyền: nội dung, yêu cầu tư vấn, nội dung website, nhân viên và nhật ký.",
  editor: "Tour, dịch vụ, cẩm nang, đối tác và thư viện ảnh.",
  consultant: "Yêu cầu tư vấn của khách.",
};

export const ROLE_ORDER: readonly StaffRole[] = ["admin", "editor", "consultant"];

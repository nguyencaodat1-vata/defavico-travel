import type { StaffRole } from "@/lib/db/schemas/auth.schema";
import { can } from "@/modules/auth/lib/permissions";

const ROLES: readonly StaffRole[] = ["admin", "editor", "consultant"];

/** Vai trò được giao xử lý yêu cầu: có quyền `inquiries`. */
export const INQUIRY_ROLES: readonly StaffRole[] = ROLES.filter((role) => can(role, "inquiries"));

/** Xuất CSV và xóa yêu cầu (dữ liệu cá nhân hàng loạt, yêu cầu xóa dữ liệu): chỉ quản trị viên. */
export function canManageInquiryData(role: StaffRole): boolean {
  return role === "admin";
}

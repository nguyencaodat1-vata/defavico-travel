import type { StaffRole } from "@/lib/db/schemas/auth.schema";

/**
 * Quyền trong khu quản trị. Mọi trang `/admin` và mọi Server Action phải kiểm quyền ở server;
 * ẩn nút trên giao diện không được tính là kiểm quyền.
 */
export const PERMISSIONS = ["content", "inquiries", "staff", "settings", "audit"] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Quản trị viên",
  editor: "Biên tập nội dung",
  consultant: "Tư vấn viên",
};

const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  admin: PERMISSIONS,
  editor: ["content"],
  consultant: ["inquiries"],
};

export function can(role: StaffRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

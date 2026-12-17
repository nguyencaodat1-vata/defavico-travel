import type { StaffRole } from "@/lib/db/schemas/auth.schema";

export type StaffSnapshot = { id: string; role: StaffRole; active: boolean };

/** Thay đổi một nhân viên: đổi vai trò hoặc khóa/mở khóa. */
export type StaffChange = { kind: "role"; role: StaffRole } | { kind: "active"; active: boolean };

export const STAFF_GUARD_MESSAGES = {
  selfRole: "Bạn không thể tự đổi vai trò của mình.",
  selfLock: "Bạn không thể tự khóa tài khoản của mình.",
  lastAdmin: "Đây là quản trị viên cuối cùng đang hoạt động. Hãy thêm một quản trị viên khác trước.",
} as const;

/** Thay đổi này có làm mất một quản trị viên đang hoạt động không. */
export function removesActiveAdmin(target: StaffSnapshot, change: StaffChange): boolean {
  if (target.role !== "admin" || !target.active) return false;
  return change.kind === "role" ? change.role !== "admin" : !change.active;
}

/**
 * Luật an toàn khi sửa nhân viên, `null` = được phép. Không ai tự khóa hay tự đổi vai trò; quản trị
 * viên cuối cùng đang hoạt động không bao giờ bị khóa hay hạ vai trò. `activeAdminCount` phải đọc
 * trong cùng transaction, sau khi đã khóa dòng (`FOR UPDATE`).
 */
export function staffChangeError(input: {
  actorId: string;
  target: StaffSnapshot;
  change: StaffChange;
  activeAdminCount: number;
}): string | null {
  const { actorId, target, change, activeAdminCount } = input;
  if (target.id === actorId) {
    if (change.kind === "role" && change.role !== target.role) return STAFF_GUARD_MESSAGES.selfRole;
    if (change.kind === "active" && !change.active) return STAFF_GUARD_MESSAGES.selfLock;
  }
  if (removesActiveAdmin(target, change) && activeAdminCount <= 1) return STAFF_GUARD_MESSAGES.lastAdmin;
  return null;
}

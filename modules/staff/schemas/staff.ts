import { z } from "zod";
import { staffRole } from "@/lib/db/schemas/auth.schema";

const id = z.uuid("Nhân viên không hợp lệ");
const role = z.enum(staffRole.enumValues, "Chọn vai trò");

export const createStaffSchema = z.object({
  name: z.string().trim().min(1, "Nhập họ tên").max(120, "Tối đa 120 ký tự"),
  email: z.string().trim().toLowerCase().min(1, "Nhập email").max(254, "Email quá dài").pipe(z.email("Email không hợp lệ")),
  role,
});
export type CreateStaffInput = z.input<typeof createStaffSchema>;

export const changeRoleSchema = z.object({ id, role });
export type ChangeRoleInput = z.input<typeof changeRoleSchema>;

export const setActiveSchema = z.object({ id, active: z.boolean() });
export type SetActiveInput = z.input<typeof setActiveSchema>;

export const staffIdSchema = z.object({ id });

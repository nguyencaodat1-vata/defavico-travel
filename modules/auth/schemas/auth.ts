import { z } from "zod";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/modules/auth/lib/password-policy";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Nhập email")
  .max(254, "Email quá dài")
  .pipe(z.email("Email không hợp lệ"));

/** Mật khẩu mới: đủ dài, không quá dài (băm mật khẩu rất dài tốn tài nguyên). */
const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Mật khẩu cần ít nhất ${PASSWORD_MIN_LENGTH} ký tự`)
  .max(PASSWORD_MAX_LENGTH, `Mật khẩu tối đa ${PASSWORD_MAX_LENGTH} ký tự`);

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Nhập mật khẩu").max(PASSWORD_MAX_LENGTH, "Email hoặc mật khẩu không đúng."),
  next: z.string().max(1024).optional(),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "Liên kết không hợp lệ").max(256, "Liên kết không hợp lệ"),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Hai mật khẩu chưa khớp" });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại").max(PASSWORD_MAX_LENGTH),
    password: newPassword,
    confirm: z.string(),
    signOutOthers: z.boolean(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Hai mật khẩu chưa khớp" })
  .refine((v) => v.password !== v.currentPassword, { path: ["password"], message: "Mật khẩu mới phải khác mật khẩu hiện tại" });

export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

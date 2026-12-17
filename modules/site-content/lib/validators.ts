import { z } from "zod";

/** Ô chữ một dòng, đã cắt khoảng trắng hai đầu. */
export const textLine = (max = 160) => z.string().trim().max(max, `Tối đa ${max} ký tự`);
export const requiredLine = (max = 160) => textLine(max).min(1, "Không được để trống");

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const slugSchema = z
  .string()
  .trim()
  .min(1, "Không được để trống")
  .max(120, "Tối đa 120 ký tự")
  .regex(SLUG_PATTERN, "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang");

export const publishStatusSchema = z.enum(["draft", "published"], { message: "Trạng thái không hợp lệ" });

export const idSchema = z.uuid("Mã không hợp lệ. Hãy tải lại trang.");

/** Mốc `updatedAt` đã đọc lúc mở form, dạng ISO. */
export const updatedAtSchema = z.iso.datetime({ message: "Thiếu mốc thời gian. Hãy tải lại trang." });

/** Địa chỉ website ngoài: để trống hoặc `https://`. */
export const httpsUrl = z
  .string()
  .trim()
  .max(500, "Tối đa 500 ký tự")
  .refine((v) => v === "" || /^https:\/\/[^\s\\]+$/.test(v), { message: "Dùng địa chỉ bắt đầu bằng https://" });

export function isUuid(value: string): boolean {
  return idSchema.safeParse(value).success;
}

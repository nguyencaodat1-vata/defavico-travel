import { createHmac, timingSafeEqual } from "node:crypto";
import { accountSubject } from "./throttle";

/**
 * Cookie "thiết bị quen": cấp sau khi đăng nhập đúng, ký theo từng tài khoản. Lượt đăng nhập từ thiết
 * bị quen dùng bộ đếm riêng, nên người ngoài cố tình nhập sai nhiều lần không khóa được nhân viên
 * khỏi máy họ vẫn dùng. Cookie không thay mật khẩu và không cho thêm quyền nào.
 */
export const KNOWN_DEVICE_COOKIE = "defavico.device";
export const KNOWN_DEVICE_MAX_AGE = 180 * 24 * 60 * 60;

export function knownDeviceToken(email: string, secret: string): string {
  return createHmac("sha256", secret).update(accountSubject(email, "known-device:v1")).digest("base64url");
}

export function isKnownDevice(token: string | undefined, email: string, secret: string | undefined): boolean {
  if (!token || !secret) return false;
  const expected = Buffer.from(knownDeviceToken(email, secret));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

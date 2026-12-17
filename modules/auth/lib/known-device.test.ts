import { expect, test } from "bun:test";
import { isKnownDevice, knownDeviceToken } from "./known-device";

test("chỉ đúng với tài khoản và khóa đã ký", () => {
  const token = knownDeviceToken("A@Example.test", "khoa-1");
  expect(isKnownDevice(token, "a@example.test", "khoa-1")).toBe(true);
  expect(isKnownDevice(token, "b@example.test", "khoa-1")).toBe(false);
  expect(isKnownDevice(token, "a@example.test", "khoa-2")).toBe(false);
  expect(isKnownDevice(undefined, "a@example.test", "khoa-1")).toBe(false);
  expect(isKnownDevice("x", "a@example.test", "khoa-1")).toBe(false);
  expect(isKnownDevice(token, "a@example.test", undefined)).toBe(false);
});

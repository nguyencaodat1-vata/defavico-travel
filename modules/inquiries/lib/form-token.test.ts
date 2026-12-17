import { expect, test } from "bun:test";
import { checkFormToken, issueFormToken, MAX_AGE_MS, MIN_FILL_MS } from "./form-token";

const secret = "khoa-thu-nghiem";
const t0 = 1_766_000_000_000;

test("vé hợp lệ sau thời gian điền tối thiểu", () => {
  const token = issueFormToken(t0, secret);
  expect(checkFormToken(token, t0 + MIN_FILL_MS, secret)).toBe("ok");
  expect(checkFormToken(token, t0 + 11 * 3600_000, secret)).toBe("ok");
});

test("gửi quá nhanh", () => {
  expect(checkFormToken(issueFormToken(t0, secret), t0 + 500, secret)).toBe("too-fast");
});

test("vé giả, sửa thời điểm hoặc khác khóa đều không hợp lệ", () => {
  const token = issueFormToken(t0, secret);
  const [, mac] = token.split(".");
  expect(checkFormToken(`${t0 - 60_000}.${mac}`, t0 + 10_000, secret)).toBe("invalid");
  expect(checkFormToken(token, t0 + 10_000, "khoa-khac")).toBe("invalid");
  expect(checkFormToken("", t0, secret)).toBe("invalid");
  expect(checkFormToken(undefined, t0, secret)).toBe("invalid");
  expect(checkFormToken(42, t0, secret)).toBe("invalid");
});

test("vé ghi thời điểm ở tương lai bị từ chối", () => {
  expect(checkFormToken(issueFormToken(t0 + 3600_000, secret), t0, secret)).toBe("invalid");
});

test("vé hết hạn sau 12 giờ", () => {
  const issued = 1_700_000_000_000;
  const token = issueFormToken(issued, "khoa");
  expect(checkFormToken(token, issued + MAX_AGE_MS, "khoa")).toBe("ok");
  expect(checkFormToken(token, issued + MAX_AGE_MS + 1, "khoa")).toBe("invalid");
});

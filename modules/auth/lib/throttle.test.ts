import { expect, test } from "bun:test";
import { accountSubject, tooManyAttemptsMessage } from "./throttle";

test("accountSubject không chứa email và không phân biệt hoa thường", () => {
  const subject = accountSubject("Ten.Nguoi@Example.com");
  expect(subject).not.toContain("example");
  expect(subject).toBe(accountSubject("  ten.nguoi@example.com "));
  expect(accountSubject("a@b.co", "reset")).not.toBe(accountSubject("a@b.co"));
});

test("tooManyAttemptsMessage làm tròn lên phút", () => {
  expect(tooManyAttemptsMessage(1)).toBe("Bạn đã thử quá nhiều lần. Hãy thử lại sau 1 phút.");
  expect(tooManyAttemptsMessage(61)).toBe("Bạn đã thử quá nhiều lần. Hãy thử lại sau 2 phút.");
});

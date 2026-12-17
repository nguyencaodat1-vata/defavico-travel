import { expect, test } from "bun:test";
import { formatDate, formatDateTime, formatElapsed } from "./format";

test("formatDateTime dùng giờ Paris và dạng dd/MM/yyyy HH:mm", () => {
  // 08:05 UTC = 09:05 giờ Paris (mùa đông).
  expect(formatDateTime(new Date("2026-12-17T08:05:00Z"))).toBe("17/12/2026 09:05");
  // 22:30 UTC mùa hè = 00:30 hôm sau ở Paris.
  expect(formatDateTime(new Date("2026-07-01T22:30:00Z"))).toBe("02/07/2026 00:30");
  expect(formatDate(new Date("2026-07-01T22:30:00Z"))).toBe("02/07/2026");
});

test("formatElapsed", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms);
  expect(formatElapsed(ago(20_000), now)).toBe("vừa xong");
  expect(formatElapsed(ago(12 * 60_000), now)).toBe("12 phút");
  expect(formatElapsed(ago(3 * 3_600_000 + 5 * 60_000), now)).toBe("3 giờ");
  expect(formatElapsed(ago(50 * 3_600_000), now)).toBe("2 ngày");
});

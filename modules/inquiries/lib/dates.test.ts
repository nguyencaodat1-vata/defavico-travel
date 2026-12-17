import { expect, test } from "bun:test";
import { formatIsoDate, isIsoDate, parisToday } from "./dates";
import { inboxHref, parseInboxParams } from "./inbox-params";

test("parisToday theo giờ Paris, không theo UTC", () => {
  // 23:30 UTC ngày 31/12 là 00:30 ngày 01/01 ở Paris (mùa đông, UTC+1).
  expect(parisToday(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  // 22:30 UTC ngày 30/06 là 00:30 ngày 01/07 ở Paris (mùa hè, UTC+2).
  expect(parisToday(new Date("2026-06-30T22:30:00Z"))).toBe("2026-07-01");
  expect(parisToday(new Date("2026-06-30T21:30:00Z"))).toBe("2026-06-30");
});

test("isIsoDate chỉ nhận ngày có thật", () => {
  expect(isIsoDate("2028-02-29")).toBe(true);
  expect(isIsoDate("2027-02-29")).toBe(false);
  expect(isIsoDate("2026-13-01")).toBe(false);
  expect(isIsoDate("26-12-01")).toBe(false);
  expect(isIsoDate("2026-12-01T00:00")).toBe(false);
});

test("formatIsoDate", () => {
  expect(formatIsoDate("2026-12-24")).toBe("24/12/2026");
});

test("parseInboxParams bỏ giá trị lạ", () => {
  expect(parseInboxParams({})).toEqual({ status: null, assignee: null, page: 1 });
  expect(parseInboxParams({ "trang-thai": "moi", "phu-trach": "cua-toi", trang: "3" })).toEqual({
    status: "new",
    assignee: "mine",
    page: 3,
  });
  expect(parseInboxParams({ "trang-thai": "new", "phu-trach": "x", trang: "-2" })).toEqual({ status: null, assignee: null, page: 1 });
  expect(parseInboxParams({ trang: ["2", "3"] }).page).toBe(1);
});

test("inboxHref bỏ tham số mặc định", () => {
  expect(inboxHref({ status: null, assignee: null, page: 1 })).toBe("/admin/yeu-cau");
  expect(inboxHref({ status: "won", assignee: "unassigned", page: 2 })).toBe("/admin/yeu-cau?trang-thai=da-chot&phu-trach=chua-giao&trang=2");
});

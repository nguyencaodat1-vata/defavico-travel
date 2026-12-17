import { expect, test } from "bun:test";
import { auditHref, auditTypeLabel, parseAuditParams } from "./labels";

test("parseAuditParams", () => {
  expect(parseAuditParams({})).toEqual({ type: null, page: 1 });
  expect(parseAuditParams({ loai: "staff", trang: "3" })).toEqual({ type: "staff", page: 3 });
  expect(parseAuditParams({ loai: "x' or 1=1", trang: "-2" })).toEqual({ type: null, page: 1 });
  expect(parseAuditParams({ loai: ["a", "b"], trang: "0" })).toEqual({ type: null, page: 1 });
  expect(parseAuditParams({ trang: "1e9" })).toEqual({ type: null, page: 1 });
});

test("auditHref bỏ tham số mặc định", () => {
  expect(auditHref({ type: null, page: 1 })).toBe("/admin/nhat-ky");
  expect(auditHref({ type: "tour", page: 1 })).toBe("/admin/nhat-ky?loai=tour");
  expect(auditHref({ type: "tour", page: 2 })).toBe("/admin/nhat-ky?loai=tour&trang=2");
});

test("auditTypeLabel", () => {
  expect(auditTypeLabel("staff")).toBe("Nhân viên");
  expect(auditTypeLabel("khac")).toBe("khac");
});

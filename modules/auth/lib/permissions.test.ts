import { expect, test } from "bun:test";
import { can } from "./permissions";

test("mỗi vai trò chỉ có đúng quyền của mình", () => {
  expect(can("admin", "staff")).toBe(true);
  expect(can("editor", "content")).toBe(true);
  expect(can("editor", "inquiries")).toBe(false);
  expect(can("editor", "settings")).toBe(false);
  expect(can("consultant", "inquiries")).toBe(true);
  expect(can("consultant", "content")).toBe(false);
  expect(can("consultant", "staff")).toBe(false);
});

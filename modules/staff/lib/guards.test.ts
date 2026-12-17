import { describe, expect, test } from "bun:test";
import { removesActiveAdmin, STAFF_GUARD_MESSAGES, staffChangeError, type StaffSnapshot } from "./guards";

const admin = (id: string, active = true): StaffSnapshot => ({ id, role: "admin", active });
const editor = (id: string, active = true): StaffSnapshot => ({ id, role: "editor", active });

describe("staffChangeError", () => {
  test("không tự khóa, không tự đổi vai trò", () => {
    expect(staffChangeError({ actorId: "a", target: admin("a"), change: { kind: "active", active: false }, activeAdminCount: 3 })).toBe(
      STAFF_GUARD_MESSAGES.selfLock,
    );
    expect(staffChangeError({ actorId: "a", target: admin("a"), change: { kind: "role", role: "editor" }, activeAdminCount: 3 })).toBe(
      STAFF_GUARD_MESSAGES.selfRole,
    );
    // Giữ nguyên vai trò của chính mình thì không sao.
    expect(staffChangeError({ actorId: "a", target: admin("a"), change: { kind: "role", role: "admin" }, activeAdminCount: 1 })).toBeNull();
  });

  test("không khóa hay hạ quản trị viên cuối cùng đang hoạt động", () => {
    expect(staffChangeError({ actorId: "x", target: admin("b"), change: { kind: "active", active: false }, activeAdminCount: 1 })).toBe(
      STAFF_GUARD_MESSAGES.lastAdmin,
    );
    expect(staffChangeError({ actorId: "x", target: admin("b"), change: { kind: "role", role: "consultant" }, activeAdminCount: 1 })).toBe(
      STAFF_GUARD_MESSAGES.lastAdmin,
    );
  });

  test("được khóa hay hạ quản trị viên khi còn quản trị viên khác", () => {
    expect(staffChangeError({ actorId: "a", target: admin("b"), change: { kind: "active", active: false }, activeAdminCount: 2 })).toBeNull();
    expect(staffChangeError({ actorId: "a", target: admin("b"), change: { kind: "role", role: "editor" }, activeAdminCount: 2 })).toBeNull();
  });

  test("nhân viên không phải quản trị viên, hoặc quản trị viên đã khóa, không bị luật này chặn", () => {
    expect(staffChangeError({ actorId: "a", target: editor("b"), change: { kind: "active", active: false }, activeAdminCount: 1 })).toBeNull();
    expect(staffChangeError({ actorId: "a", target: editor("b"), change: { kind: "role", role: "admin" }, activeAdminCount: 1 })).toBeNull();
    expect(staffChangeError({ actorId: "a", target: admin("b", false), change: { kind: "role", role: "editor" }, activeAdminCount: 1 })).toBeNull();
    expect(staffChangeError({ actorId: "a", target: admin("b", false), change: { kind: "active", active: true }, activeAdminCount: 1 })).toBeNull();
  });
});

test("removesActiveAdmin", () => {
  expect(removesActiveAdmin(admin("a"), { kind: "role", role: "admin" })).toBe(false);
  expect(removesActiveAdmin(admin("a"), { kind: "role", role: "editor" })).toBe(true);
  expect(removesActiveAdmin(admin("a"), { kind: "active", active: true })).toBe(false);
  expect(removesActiveAdmin(admin("a"), { kind: "active", active: false })).toBe(true);
  expect(removesActiveAdmin(editor("a"), { kind: "active", active: false })).toBe(false);
});

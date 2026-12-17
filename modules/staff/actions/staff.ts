"use server";

import { randomBytes } from "node:crypto";
import { and, eq, inArray, or } from "drizzle-orm";
import { refresh } from "next/cache";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { db, type Transaction } from "@/lib/db";
import { accounts, sessions, type StaffRole, users } from "@/lib/db/schemas/auth.schema";
import { writeAudit } from "@/modules/audit/lib/write";
import { sendInviteEmail, revokeSetPasswordLinks } from "@/modules/auth/lib/invite";
import { can, ROLE_LABELS } from "@/modules/auth/lib/permissions";
import { authorize, FORBIDDEN_MESSAGE, type Viewer } from "@/modules/auth/lib/session";
import { auth } from "@/modules/auth/server";
import { type StaffChange, staffChangeError } from "@/modules/staff/lib/guards";
import {
  type ChangeRoleInput,
  changeRoleSchema,
  type CreateStaffInput,
  createStaffSchema,
  type SetActiveInput,
  setActiveSchema,
  staffIdSchema,
} from "@/modules/staff/schemas/staff";

const NOT_FOUND = "Không tìm thấy nhân viên. Hãy tải lại trang.";
const EMAIL_TAKEN = "Email này đã có tài khoản.";

/** Lỗi trùng khóa duy nhất của Postgres, có thể nằm trong `cause` do Drizzle bọc lại. */
function isUniqueViolation(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 5; depth++) {
    if (typeof e === "object" && "code" in e && (e as { code?: unknown }).code === "23505") return true;
    e = typeof e === "object" && "cause" in e ? (e as { cause?: unknown }).cause : undefined;
  }
  return false;
}

/**
 * Khóa dòng của người bị sửa, người sửa và mọi quản trị viên đang hoạt động (theo thứ tự id để
 * không deadlock), rồi kiểm lại quyền người sửa và luật quản trị viên cuối cùng trên dữ liệu đã khóa.
 */
type LockedTarget = { id: string; name: string; role: StaffRole; active: boolean };

async function lockForChange(
  tx: Transaction,
  actor: Viewer,
  targetId: string,
  change: StaffChange,
): Promise<{ ok: false; error: string } | { ok: true; target: LockedTarget }> {
  const rows = await tx
    .select({ id: users.id, name: users.name, role: users.role, active: users.active })
    .from(users)
    .where(or(inArray(users.id, [targetId, actor.id]), and(eq(users.role, "admin"), eq(users.active, true))))
    .orderBy(users.id)
    .for("update");
  const actorRow = rows.find((r) => r.id === actor.id);
  if (!actorRow?.active || !can(actorRow.role, "staff")) return { ok: false, error: FORBIDDEN_MESSAGE };
  const target = rows.find((r) => r.id === targetId);
  if (!target) return { ok: false, error: NOT_FOUND };
  const activeAdminCount = rows.filter((r) => r.role === "admin" && r.active).length;
  const error = staffChangeError({ actorId: actor.id, target, change, activeAdminCount });
  return error ? { ok: false, error } : { ok: true, target };
}

/**
 * Tạo nhân viên: tài khoản + đăng nhập bằng mật khẩu ngẫu nhiên không ai biết, rồi gửi email đặt
 * mật khẩu. Email lỗi thì vẫn giữ tài khoản và báo rõ để gửi lại.
 */
export async function createStaff(input: CreateStaffInput): Promise<ActionResult<{ emailSent: boolean }>> {
  const viewer = await authorize("staff");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = createStaffSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { name, email, role } = parsed.data;

  const { password } = await auth.$context;
  const passwordHash = await password.hash(randomBytes(32).toString("base64url"));

  let created: { id: string; name: string; email: string } | null;
  try {
    created = await db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (existing) return null;
      const [user] = await tx
        .insert(users)
        .values({ name, email, role, active: true, emailVerified: false })
        .returning({ id: users.id, name: users.name, email: users.email });
      await tx.insert(accounts).values({ userId: user!.id, accountId: user!.id, providerId: "credential", password: passwordHash });
      await writeAudit(tx, viewer, {
        action: "staff.create",
        entityType: "staff",
        entityId: user!.id,
        summary: `Tạo tài khoản ${name} (${ROLE_LABELS[role]})`,
      });
      return user!;
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    created = null;
  }
  if (!created) return fail("Vui lòng kiểm tra các ô được đánh dấu.", { email: EMAIL_TAKEN });

  const emailSent = await sendInviteEmail(created);
  refresh();
  return emailSent
    ? ok({ emailSent }, `Đã tạo tài khoản và gửi email đặt mật khẩu cho ${created.name}.`)
    : ok(
        { emailSent },
        `Đã tạo tài khoản cho ${created.name} nhưng chưa gửi được email đặt mật khẩu. Hãy bấm "Gửi lại email" trong danh sách khi email hoạt động trở lại.`,
      );
}

/** Đổi vai trò. Không tự đổi vai trò mình; không hạ quản trị viên cuối cùng đang hoạt động. */
export async function changeStaffRole(input: ChangeRoleInput): Promise<ActionResult> {
  const viewer = await authorize("staff");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = changeRoleSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, role } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const locked = await lockForChange(tx, viewer, id, { kind: "role", role });
    if (!locked.ok) return fail(locked.error);
    const { target } = locked;
    if (target.role === role) return ok(undefined, "Vai trò không thay đổi.");
    await tx.update(users).set({ role }).where(eq(users.id, id));
    await writeAudit(tx, viewer, {
      action: "staff.role",
      entityType: "staff",
      entityId: id,
      summary: `Đổi vai trò ${target.name}: ${ROLE_LABELS[target.role]} → ${ROLE_LABELS[role]}`,
    });
    return ok(undefined, `Đã đổi vai trò của ${target.name} thành ${ROLE_LABELS[role]}.`);
  });
  if (result.ok) refresh();
  return result;
}

/**
 * Khóa hoặc mở khóa. Khóa thì xóa mọi phiên và liên kết đặt mật khẩu của người đó trong cùng
 * transaction, nên họ bị đăng xuất ngay ở request kế tiếp.
 */
export async function setStaffActive(input: SetActiveInput): Promise<ActionResult> {
  const viewer = await authorize("staff");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = setActiveSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, active } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const locked = await lockForChange(tx, viewer, id, { kind: "active", active });
    if (!locked.ok) return fail(locked.error);
    const { target } = locked;
    if (target.active === active) return ok(undefined, active ? "Tài khoản đang hoạt động." : "Tài khoản đã bị khóa từ trước.");
    await tx.update(users).set({ active }).where(eq(users.id, id));
    if (!active) {
      await tx.delete(sessions).where(eq(sessions.userId, id));
      await revokeSetPasswordLinks(tx, id);
    }
    await writeAudit(tx, viewer, {
      action: active ? "staff.unlock" : "staff.lock",
      entityType: "staff",
      entityId: id,
      summary: active ? `Mở khóa tài khoản ${target.name}` : `Khóa tài khoản ${target.name}`,
    });
    return ok(undefined, active ? `Đã mở khóa tài khoản ${target.name}.` : `Đã khóa tài khoản ${target.name} và đăng xuất mọi phiên.`);
  });
  if (result.ok) refresh();
  return result;
}

/** Gửi lại email đặt mật khẩu cho một nhân viên đang hoạt động. */
export async function resendSetPasswordEmail(input: { id: string }): Promise<ActionResult> {
  const viewer = await authorize("staff");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = staffIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);

  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, active: users.active })
    .from(users)
    .where(eq(users.id, parsed.data.id))
    .limit(1);
  if (!user) return fail(NOT_FOUND);
  if (!user.active) return fail("Tài khoản đang khóa. Hãy mở khóa trước khi gửi email.");

  if (!(await sendInviteEmail(user))) {
    return fail("Không gửi được email đặt mật khẩu. Tài khoản vẫn giữ nguyên. Hãy thử lại sau hoặc báo bộ phận kỹ thuật kiểm tra cấu hình email.");
  }
  await writeAudit(db, viewer, {
    action: "staff.invite",
    entityType: "staff",
    entityId: user.id,
    summary: `Gửi lại email đặt mật khẩu cho ${user.name}`,
  });
  refresh();
  return ok(undefined, `Đã gửi email đặt mật khẩu cho ${user.name}.`);
}

import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { StaffRole } from "@/lib/db/schemas/auth.schema";
import { auth } from "@/modules/auth/server";
import { can, type Permission } from "./permissions";
import { ADMIN_PATH_HEADER } from "./request-path";
import { loginPath } from "./safe-redirect";

/** Nhân viên đang đăng nhập. */
export type Viewer = { id: string; name: string; email: string; role: StaffRole };

/** Nhân viên của request hiện tại, `null` nếu chưa đăng nhập hoặc tài khoản đã khóa. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !session.user.active) return null;
  const { id, name, email, role } = session.user;
  return { id, name, email, role: role as StaffRole };
});

/**
 * Dùng trong trang `/admin`: chưa đăng nhập → trang đăng nhập (kèm `?tiep=` để quay lại đúng
 * trang); thiếu quyền → `/admin`.
 */
export async function requirePage(permission?: Permission): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(loginPath((await headers()).get(ADMIN_PATH_HEADER)));
  if (permission && !can(viewer.role, permission)) redirect("/admin");
  return viewer;
}

/**
 * Dùng ở dòng đầu mọi Server Action quản trị. `null` = từ chối, action trả
 * `fail(FORBIDDEN_MESSAGE)`.
 */
export async function authorize(permission: Permission): Promise<Viewer | null> {
  const viewer = await getViewer();
  return viewer && can(viewer.role, permission) ? viewer : null;
}

export const FORBIDDEN_MESSAGE = "Bạn không có quyền thực hiện thao tác này. Hãy đăng nhập lại nếu cần.";

import "server-only";
import { asc, desc, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schemas/auth.schema";

/** Mọi nhân viên: đang hoạt động trước, rồi theo vai trò và tên. */
export async function listStaff() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.active), sql`array_position(array['admin','editor','consultant']::staff_role[], ${users.role})`, asc(users.name));
}
export type StaffRow = Awaited<ReturnType<typeof listStaff>>[number];

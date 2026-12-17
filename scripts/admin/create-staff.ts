/**
 * Tạo tài khoản quản trị đầu tiên trên môi trường thật. Mật khẩu đọc từ biến `STAFF_PASSWORD` để
 * không nằm trong danh sách tham số của tiến trình.
 *
 * STAFF_PASSWORD='...' bun run staff:create --email ten@congty.com --name "Họ tên" --role admin
 */
import { parseArgs } from "node:util";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { db } from "../../lib/db";
import { accounts, staffRole, users } from "../../lib/db/schemas/auth.schema";

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "admin" } } });
const input = z
  .object({ email: z.email().toLowerCase(), name: z.string().trim().min(1), role: z.enum(staffRole.enumValues), password: z.string().min(12) })
  .safeParse({ ...values, password: process.env.STAFF_PASSWORD });

if (!input.success) {
  console.error("Thiếu hoặc sai thông tin:", input.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  process.exit(1);
}

const { email, name, role, password } = input.data;
await db.transaction(async (tx) => {
  const [user] = await tx.insert(users).values({ email, name, role, emailVerified: true }).returning({ id: users.id });
  await tx.insert(accounts).values({ userId: user!.id, accountId: user!.id, providerId: "credential", password: await hashPassword(password) });
});
console.info(`Đã tạo tài khoản ${role}.`);
process.exit(0);

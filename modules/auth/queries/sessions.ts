import "server-only";
import { and, count, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { sessions } from "@/lib/db/schemas/auth.schema";

/** Số phiên còn hạn của một nhân viên, gồm cả phiên hiện tại. */
export async function countActiveSessions(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date())));
  return row?.n ?? 0;
}

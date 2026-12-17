import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { auditLogs } from "@/lib/db/schemas/site.schema";
import { AUDIT_PAGE_SIZE } from "@/modules/audit/lib/labels";

/** Một trang nhật ký, mới nhất trước, lọc theo loại đối tượng nếu có. */
export async function listAuditLogs({ type, page }: { type: string | null; page: number }) {
  const where = type ? eq(auditLogs.entityType, type) : undefined;
  const [rows, totals] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        actorName: auditLogs.actorName,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        summary: auditLogs.summary,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(where)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(AUDIT_PAGE_SIZE)
      .offset((page - 1) * AUDIT_PAGE_SIZE),
    db.select({ n: count() }).from(auditLogs).where(where),
  ]);
  const total = totals[0]?.n ?? 0;
  return { rows, total, pageCount: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)) };
}

/** Các loại đối tượng đã có trong nhật ký, cho bộ lọc. */
export async function listAuditTypes(): Promise<string[]> {
  const rows = await db.selectDistinct({ type: auditLogs.entityType }).from(auditLogs).orderBy(auditLogs.entityType);
  return rows.map((r) => r.type);
}

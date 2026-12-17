import "server-only";
import type { DbClient } from "@/lib/db";
import { auditLogs } from "@/lib/db/schemas/site.schema";
import type { Viewer } from "@/modules/auth/lib/session";

/**
 * Ghi dấu vết thay đổi, gọi trong cùng transaction với thay đổi. `summary` là câu tiếng Việt ngắn,
 * không chứa tên, email hay số điện thoại của khách.
 */
export async function writeAudit(
  client: DbClient,
  actor: Pick<Viewer, "id" | "name">,
  entry: { action: string; entityType: string; entityId: string; summary: string },
): Promise<void> {
  await client.insert(auditLogs).values({ actorId: actor.id, actorName: actor.name, ...entry });
}

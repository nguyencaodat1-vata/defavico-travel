"use server";

import { and, eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { siteSections } from "@/lib/db/schemas/site.schema";
import { writeAudit } from "@/modules/audit/lib/write";
import { authorize, FORBIDDEN_MESSAGE } from "@/modules/auth/lib/session";
import { CONFLICT_MESSAGE, unchangedSince } from "@/modules/site-content/lib/concurrency";
import { isLegalKey, legalPublishError } from "@/modules/site-content/lib/legal";
import { updatedAtSchema } from "@/modules/site-content/lib/validators";
import { SECTION_LABELS, SECTION_SCHEMAS, type SectionKey } from "@/modules/site-content/schemas/sections";

const envelope = z.object({ key: z.string().max(40), data: z.unknown(), updatedAt: updatedAtSchema });

const UNKNOWN_SECTION = "Không tìm thấy khu vực nội dung này.";
const MISSING_ROW = "Khu vực này chưa có dữ liệu gốc. Hãy báo bộ phận kỹ thuật chạy lại bước nạp nội dung ban đầu.";

function isSectionKey(key: string): key is SectionKey {
  return Object.hasOwn(SECTION_SCHEMAS, key);
}

/**
 * Lưu một khu vực nội dung website. Kiểm bằng đúng schema của khu vực; trang pháp lý còn đoạn
 * `[CẦN BỔ SUNG ...]` thì không được bật hiển thị.
 */
export async function saveSection(input: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  const viewer = await authorize("settings");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const request = envelope.safeParse(input);
  if (!request.success) return failFromZod(request.error);
  const { key, updatedAt } = request.data;
  if (!isSectionKey(key)) return fail(UNKNOWN_SECTION);

  const parsed = SECTION_SCHEMAS[key].safeParse(request.data.data);
  if (!parsed.success) return failFromZod(parsed.error);
  const data = parsed.data;

  let legalChange: boolean | null = null;
  if (isLegalKey(key)) {
    const legal = data as { published: boolean; body: string };
    const problem = legalPublishError(legal);
    if (problem) return fail(problem, { published: problem });
  }

  const label = SECTION_LABELS[key];
  const result = await db.transaction(async (tx): Promise<ActionResult<{ updatedAt: string }>> => {
    const [current] = await tx.select({ data: siteSections.data }).from(siteSections).where(eq(siteSections.key, key)).for("update");
    if (!current) return fail(MISSING_ROW);
    if (isLegalKey(key)) {
      const before = (current.data as { published?: unknown } | null)?.published === true;
      const after = (data as { published: boolean }).published;
      legalChange = before === after ? null : after;
    }
    const [row] = await tx
      .update(siteSections)
      .set({ data, updatedBy: viewer.id, updatedAt: new Date() })
      .where(and(eq(siteSections.key, key), unchangedSince(siteSections.updatedAt, updatedAt)))
      .returning({ updatedAt: siteSections.updatedAt });
    if (!row) return fail(CONFLICT_MESSAGE);
    await writeAudit(tx, viewer, {
      action: legalChange === null ? "site.update" : legalChange ? "site.publish" : "site.unpublish",
      entityType: "site",
      entityId: key,
      summary: legalChange === null ? `Cập nhật "${label}"` : `${legalChange ? "Bật" : "Tắt"} hiển thị "${label}"`,
    });
    return ok({ updatedAt: row.updatedAt.toISOString() }, `Đã lưu "${label}".`);
  });
  if (result.ok) {
    updateTag(CACHE_TAGS.site);
    refresh();
  }
  return result;
}

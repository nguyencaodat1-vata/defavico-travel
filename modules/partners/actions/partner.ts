"use server";

import { and, asc, eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { partners } from "@/lib/db/schemas/catalog.schema";
import { writeAudit } from "@/modules/audit/lib/write";
import { authorize, FORBIDDEN_MESSAGE } from "@/modules/auth/lib/session";
import { createPartnerSchema, partnerIdSchema, partnerMoveSchema, partnerStatusSchema, updatePartnerSchema } from "@/modules/partners/schemas/partner";
import { CONFLICT_MESSAGE, unchangedSince } from "@/modules/site-content/lib/concurrency";
import { moveId } from "@/modules/site-content/lib/reorder";

const NOT_FOUND = "Không tìm thấy đối tác. Hãy tải lại trang.";

function done() {
  updateTag(CACHE_TAGS.partners);
  refresh();
}

export async function createPartner(input: unknown): Promise<ActionResult<{ id: string; updatedAt: string }>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = createPartnerSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const fields = parsed.data;

  const created = await db.transaction(async (tx) => {
    const [last] = await tx.select({ max: sql<number>`coalesce(max(${partners.sortOrder}), -1)` }).from(partners);
    const [row] = await tx
      .insert(partners)
      .values({ ...fields, sortOrder: (last?.max ?? -1) + 1 })
      .returning({ id: partners.id, updatedAt: partners.updatedAt });
    await writeAudit(tx, viewer, { action: "partner.create", entityType: "partner", entityId: row!.id, summary: `Thêm đối tác "${fields.name}"` });
    return row!;
  });
  done();
  return ok({ id: created.id, updatedAt: created.updatedAt.toISOString() }, "Đã thêm đối tác.");
}

export async function updatePartner(input: unknown): Promise<ActionResult<{ id: string; updatedAt: string }>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = updatePartnerSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, updatedAt, ...fields } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult<{ id: string; updatedAt: string }>> => {
    const [row] = await tx
      .update(partners)
      .set({ ...fields, updatedAt: new Date() })
      .where(and(eq(partners.id, id), unchangedSince(partners.updatedAt, updatedAt)))
      .returning({ updatedAt: partners.updatedAt });
    if (!row) {
      const [exists] = await tx.select({ id: partners.id }).from(partners).where(eq(partners.id, id));
      return fail(exists ? CONFLICT_MESSAGE : NOT_FOUND);
    }
    await writeAudit(tx, viewer, { action: "partner.update", entityType: "partner", entityId: id, summary: `Sửa đối tác "${fields.name}"` });
    return ok({ id, updatedAt: row.updatedAt.toISOString() }, "Đã lưu đối tác.");
  });
  if (result.ok) done();
  return result;
}

export async function setPartnerStatus(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = partnerStatusSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, status, updatedAt } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [row] = await tx
      .update(partners)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(partners.id, id), unchangedSince(partners.updatedAt, updatedAt)))
      .returning({ name: partners.name });
    if (!row) {
      const [exists] = await tx.select({ id: partners.id }).from(partners).where(eq(partners.id, id));
      return fail(exists ? CONFLICT_MESSAGE : NOT_FOUND);
    }
    await writeAudit(tx, viewer, {
      action: status === "published" ? "partner.publish" : "partner.unpublish",
      entityType: "partner",
      entityId: id,
      summary: `${status === "published" ? "Hiển thị" : "Ẩn"} đối tác "${row.name}"`,
    });
    return ok(undefined, status === "published" ? `Đã hiển thị "${row.name}".` : `Đã ẩn "${row.name}".`);
  });
  if (result.ok) done();
  return result;
}

export async function deletePartner(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = partnerIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [row] = await tx.delete(partners).where(eq(partners.id, id)).returning({ name: partners.name });
    if (!row) return fail(NOT_FOUND);
    await writeAudit(tx, viewer, { action: "partner.delete", entityType: "partner", entityId: id, summary: `Xóa đối tác "${row.name}"` });
    return ok(undefined, `Đã xóa "${row.name}".`);
  });
  if (result.ok) done();
  return result;
}

/** Đổi chỗ với đối tác kề. Khóa cả bảng theo thứ tự rồi ghi lại 0..n-1, không đổi `updated_at`. */
export async function movePartner(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = partnerMoveSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, direction } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const rows = await tx
      .select({ id: partners.id, name: partners.name })
      .from(partners)
      .orderBy(asc(partners.sortOrder), asc(partners.name), asc(partners.id))
      .for("update");
    const next = moveId(rows.map((r) => r.id), id, direction);
    if (!next) return rows.some((r) => r.id === id) ? ok() : fail(NOT_FOUND);
    for (const [index, partnerId] of next.entries()) {
      await tx.update(partners).set({ sortOrder: index, updatedAt: sql`${partners.updatedAt}` }).where(eq(partners.id, partnerId));
    }
    const name = rows.find((r) => r.id === id)?.name ?? "";
    await writeAudit(tx, viewer, { action: "partner.reorder", entityType: "partner", entityId: id, summary: `Đưa đối tác "${name}" ${direction === "up" ? "lên trên" : "xuống dưới"}` });
    return ok();
  });
  if (result.ok) done();
  return result;
}

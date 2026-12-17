"use server";

import { and, asc, eq, sql } from "drizzle-orm";
import { updateTag, refresh } from "next/cache";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db, type Transaction } from "@/lib/db";
import { serviceImages, services } from "@/lib/db/schemas/catalog.schema";
import { writeAudit } from "@/modules/audit/lib/write";
import { authorize, FORBIDDEN_MESSAGE } from "@/modules/auth/lib/session";
import {
  createServiceSchema,
  moveSchema,
  serviceIdSchema,
  serviceStatusSchema,
  updateServiceSchema,
} from "@/modules/services/schemas/service";
import { CONFLICT_MESSAGE, isUniqueViolation, SLUG_TAKEN_MESSAGE, unchangedSince } from "@/modules/site-content/lib/concurrency";
import { moveId } from "@/modules/site-content/lib/reorder";

const NOT_FOUND = "Không tìm thấy dịch vụ. Hãy tải lại trang.";
const NEEDS_BODY = "Dịch vụ cần có nội dung trước khi hiển thị.";
const SLUG_ERROR = fail("Vui lòng kiểm tra các ô được đánh dấu.", { slug: SLUG_TAKEN_MESSAGE });

type Fields = ReturnType<typeof createServiceSchema.parse>;

async function writeImages(tx: Transaction, serviceId: string, images: Fields["images"]) {
  await tx.delete(serviceImages).where(eq(serviceImages.serviceId, serviceId));
  if (images.length) {
    await tx.insert(serviceImages).values(images.map((image, index) => ({ serviceId, ...image, sortOrder: index })));
  }
}

function done() {
  updateTag(CACHE_TAGS.services);
  refresh();
}

export async function createService(input: unknown): Promise<ActionResult<{ id: string; updatedAt: string }>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = createServiceSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { images, ...fields } = parsed.data;

  try {
    const created = await db.transaction(async (tx) => {
      const [last] = await tx.select({ max: sql<number>`coalesce(max(${services.sortOrder}), -1)` }).from(services);
      const [row] = await tx
        .insert(services)
        .values({ ...fields, sortOrder: (last?.max ?? -1) + 1 })
        .returning({ id: services.id, updatedAt: services.updatedAt });
      await writeImages(tx, row!.id, images);
      await writeAudit(tx, viewer, { action: "service.create", entityType: "service", entityId: row!.id, summary: `Tạo dịch vụ "${fields.title}"` });
      return row!;
    });
    done();
    return ok({ id: created.id, updatedAt: created.updatedAt.toISOString() }, "Đã tạo dịch vụ.");
  } catch (error) {
    if (isUniqueViolation(error)) return SLUG_ERROR;
    throw error;
  }
}

export async function updateService(input: unknown): Promise<ActionResult<{ id: string; updatedAt: string }>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = updateServiceSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, updatedAt, images, ...fields } = parsed.data;

  try {
    const result = await db.transaction(async (tx): Promise<ActionResult<{ id: string; updatedAt: string }>> => {
      const [row] = await tx
        .update(services)
        .set({ ...fields, updatedAt: new Date() })
        .where(and(eq(services.id, id), unchangedSince(services.updatedAt, updatedAt)))
        .returning({ updatedAt: services.updatedAt });
      if (!row) {
        const [exists] = await tx.select({ id: services.id }).from(services).where(eq(services.id, id));
        return fail(exists ? CONFLICT_MESSAGE : NOT_FOUND);
      }
      await writeImages(tx, id, images);
      await writeAudit(tx, viewer, { action: "service.update", entityType: "service", entityId: id, summary: `Sửa dịch vụ "${fields.title}"` });
      return ok({ id, updatedAt: row.updatedAt.toISOString() }, "Đã lưu dịch vụ.");
    });
    if (result.ok) done();
    return result;
  } catch (error) {
    if (isUniqueViolation(error)) return SLUG_ERROR;
    throw error;
  }
}

export async function setServiceStatus(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = serviceStatusSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, status, updatedAt } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [row] = await tx
      .update(services)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(services.id, id), unchangedSince(services.updatedAt, updatedAt), status === "draft" ? undefined : sql`btrim(${services.body}) <> ''`))
      .returning({ title: services.title });
    if (!row) {
      const [current] = await tx.select({ body: services.body }).from(services).where(eq(services.id, id));
      if (!current) return fail(NOT_FOUND);
      return fail(status === "published" && !current.body.trim() ? NEEDS_BODY : CONFLICT_MESSAGE);
    }
    await writeAudit(tx, viewer, {
      action: status === "published" ? "service.publish" : "service.unpublish",
      entityType: "service",
      entityId: id,
      summary: `${status === "published" ? "Hiển thị" : "Ẩn"} dịch vụ "${row.title}"`,
    });
    return ok(undefined, status === "published" ? `Đã hiển thị "${row.title}".` : `Đã ẩn "${row.title}".`);
  });
  if (result.ok) done();
  return result;
}

export async function deleteService(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = serviceIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [row] = await tx.delete(services).where(eq(services.id, id)).returning({ title: services.title });
    if (!row) return fail(NOT_FOUND);
    await writeAudit(tx, viewer, { action: "service.delete", entityType: "service", entityId: id, summary: `Xóa dịch vụ "${row.title}"` });
    return ok(undefined, `Đã xóa "${row.title}".`);
  });
  if (result.ok) done();
  return result;
}

/** Đổi chỗ với dịch vụ kề. Khóa cả bảng theo thứ tự rồi ghi lại 0..n-1, không đổi `updated_at`. */
export async function moveService(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = moveSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, direction } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const rows = await tx
      .select({ id: services.id, title: services.title })
      .from(services)
      .orderBy(asc(services.sortOrder), asc(services.title), asc(services.id))
      .for("update");
    const next = moveId(rows.map((r) => r.id), id, direction);
    if (!next) return rows.some((r) => r.id === id) ? ok() : fail(NOT_FOUND);
    for (const [index, serviceId] of next.entries()) {
      await tx.update(services).set({ sortOrder: index, updatedAt: sql`${services.updatedAt}` }).where(eq(services.id, serviceId));
    }
    const title = rows.find((r) => r.id === id)?.title ?? "";
    await writeAudit(tx, viewer, { action: "service.reorder", entityType: "service", entityId: id, summary: `Đưa dịch vụ "${title}" ${direction === "up" ? "lên trên" : "xuống dưới"}` });
    return ok();
  });
  if (result.ok) done();
  return result;
}

"use server";

import { and, asc, eq, max, ne, or, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { type ActionResult, fail, failFromZod, type FieldErrors, ok } from "@/lib/action-result";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db, type Transaction } from "@/lib/db";
import { tourDays, tourDepartures, tourImages, tours } from "@/lib/db/schemas/catalog.schema";
import { writeAudit } from "@/modules/audit/lib/write";
import { authorize, FORBIDDEN_MESSAGE } from "@/modules/auth/lib/session";
import { getTourEditorData, type TourEditorData } from "@/modules/tours/queries/admin";
import {
  copySlug,
  moveTourSchema,
  type TourFormData,
  tourFormSchema,
  type TourFormValues,
  tourIdSchema,
  tourStatusSchema,
} from "@/modules/tours/schemas/tour";

const NOT_FOUND = "Không tìm thấy tour. Có thể tour vừa bị xóa, hãy tải lại trang.";
const STALE = "Nội dung vừa được người khác thay đổi. Hãy tải lại trang.";
const CHECK_FIELDS = "Vui lòng kiểm tra các ô được đánh dấu.";
const SLUG_TAKEN = "Đường dẫn này đã dùng cho tour khác.";
const CODE_TAKEN = "Mã tour này đã dùng cho tour khác.";

const updateMetaSchema = z.object({
  id: z.uuid("Tour không hợp lệ."),
  updatedAt: z.iso.datetime({ error: "Thiếu mốc thời gian. Hãy tải lại trang." }),
  tour: z.unknown(),
});

/** Lỗi trùng khóa duy nhất của Postgres (có thể nằm trong `cause` do Drizzle bọc lại). */
function uniqueViolation(error: unknown): { constraint: string } | null {
  for (let e: unknown = error, depth = 0; e && depth < 5; depth++) {
    if (typeof e === "object" && "code" in e && (e as { code?: unknown }).code === "23505") {
      return { constraint: String((e as { constraint?: unknown }).constraint ?? "") };
    }
    e = typeof e === "object" && "cause" in e ? (e as { cause?: unknown }).cause : undefined;
  }
  return null;
}

function uniqueFieldErrors(constraint: string): FieldErrors | null {
  if (constraint.includes("slug")) return { slug: SLUG_TAKEN };
  if (constraint.includes("code")) return { code: CODE_TAKEN };
  return null;
}

/** Cột của bảng `tours` lấy từ form (không gồm thứ tự, ngày đăng, các bảng con). */
function tourColumns(data: TourFormData) {
  return {
    name: data.name,
    slug: data.slug,
    code: data.code,
    category: data.category,
    durationDays: data.durationDays,
    nights: data.nights,
    destinations: data.destinations,
    route: data.route,
    subtitle: data.subtitle,
    summary: data.summary,
    introduction: data.introduction,
    closing: data.closing,
    priceMode: data.priceMode,
    priceFrom: data.priceFrom,
    currency: data.currency,
    inclusions: data.inclusions,
    exclusions: data.exclusions,
    terms: data.terms,
    hotels: data.hotels,
    coverImage: data.coverImage,
    coverAlt: data.coverAlt,
    catalogueUrl: data.catalogueUrl,
    featured: data.featured,
    status: data.status,
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
  };
}

/** Đường dẫn hoặc mã đã thuộc tour khác. */
async function findConflicts(tx: Transaction, data: TourFormData, excludeId?: string): Promise<FieldErrors> {
  // Mã tour so không phân biệt hoa thường: "eu001" và "EU001" dễ bị nhầm là một tour.
  const sameCode = data.code ? sql`lower(${tours.code}) = lower(${data.code})` : undefined;
  const sameKey = sameCode ? or(eq(tours.slug, data.slug), sameCode) : eq(tours.slug, data.slug);
  const rows = await tx
    .select({ slug: tours.slug, code: tours.code })
    .from(tours)
    .where(excludeId ? and(sameKey, ne(tours.id, excludeId)) : sameKey);
  const errors: FieldErrors = {};
  if (rows.some((r) => r.slug === data.slug)) errors.slug = SLUG_TAKEN;
  const code = data.code?.toLowerCase();
  if (code && rows.some((r) => r.code?.toLowerCase() === code)) errors.code = CODE_TAKEN;
  return errors;
}

/** Thay toàn bộ lịch trình, bộ ảnh và ngày khởi hành bằng dữ liệu form, trong cùng transaction. */
async function replaceChildren(tx: Transaction, tourId: string, data: Pick<TourFormData, "days" | "images" | "departures">) {
  await tx.delete(tourDays).where(eq(tourDays.tourId, tourId));
  await tx.delete(tourImages).where(eq(tourImages.tourId, tourId));
  await tx.delete(tourDepartures).where(eq(tourDepartures.tourId, tourId));
  if (data.days.length > 0) {
    await tx.insert(tourDays).values(
      data.days.map((day, i) => ({ tourId, dayNo: i + 1, title: day.title, activities: day.activities, image: day.image || null })),
    );
  }
  if (data.images.length > 0) {
    await tx.insert(tourImages).values(
      data.images.map((image, i) => ({ tourId, url: image.url, caption: image.caption, kind: image.kind, sortOrder: i })),
    );
  }
  if (data.departures.length > 0) {
    const sorted = [...data.departures].sort((a, b) => a.departsOn.localeCompare(b.departsOn));
    await tx.insert(tourDepartures).values(sorted.map((d) => ({ tourId, departsOn: d.departsOn, status: d.status, note: d.note })));
  }
}

async function nextSortOrder(tx: Transaction): Promise<number> {
  const [row] = await tx.select({ value: max(tours.sortOrder) }).from(tours);
  return (row?.value ?? -1) + 1;
}

/** Tạo tour mới; trả dữ liệu để mở trang sửa. */
export async function createTour(input: TourFormValues): Promise<ActionResult<TourEditorData>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = tourFormSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error, CHECK_FIELDS);
  const data = parsed.data;

  let result: ActionResult<TourEditorData>;
  try {
    result = await db.transaction(async (tx): Promise<ActionResult<TourEditorData>> => {
      const conflicts = await findConflicts(tx, data);
      if (Object.keys(conflicts).length > 0) return fail(CHECK_FIELDS, conflicts);
      const [created] = await tx
        .insert(tours)
        .values({
          ...tourColumns(data),
          sortOrder: await nextSortOrder(tx),
          publishedAt: data.status === "published" ? new Date() : null,
        })
        .returning({ id: tours.id });
      await replaceChildren(tx, created!.id, data);
      await writeAudit(tx, viewer, {
        action: "tour.create",
        entityType: "tour",
        entityId: created!.id,
        summary: `Tạo tour “${data.name}”${data.status === "published" ? " và đăng lên website" : " (bản nháp)"}`,
      });
      const saved = await getTourEditorData(created!.id, tx);
      return ok(saved!, "Đã tạo tour.");
    });
  } catch (error) {
    const fields = uniqueFieldErrors(uniqueViolation(error)?.constraint ?? "");
    if (!fields) throw error;
    result = fail(CHECK_FIELDS, fields);
  }
  if (result.ok) updateTag(CACHE_TAGS.tours);
  return result;
}

/**
 * Lưu toàn bộ form sửa tour. Chỉ ghi khi `updated_at` còn đúng như lúc mở form; bảng con được thay
 * mới trong cùng transaction.
 */
export async function updateTour(input: {
  id: string;
  updatedAt: string;
  tour: TourFormValues;
}): Promise<ActionResult<TourEditorData>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const meta = updateMetaSchema.safeParse(input);
  if (!meta.success) return fail(STALE);
  const parsed = tourFormSchema.safeParse(meta.data.tour);
  if (!parsed.success) return failFromZod(parsed.error, CHECK_FIELDS);
  const { id, updatedAt } = meta.data;
  const data = parsed.data;

  let result: ActionResult<TourEditorData>;
  try {
    result = await db.transaction(async (tx): Promise<ActionResult<TourEditorData>> => {
      const [current] = await tx
        .select({ updatedAt: tours.updatedAt, slug: tours.slug, status: tours.status, publishedAt: tours.publishedAt })
        .from(tours)
        .where(eq(tours.id, id))
        .for("update");
      if (!current) return fail(NOT_FOUND);
      if (current.updatedAt.getTime() !== new Date(updatedAt).getTime()) return fail(STALE);
      const conflicts = await findConflicts(tx, data, id);
      if (Object.keys(conflicts).length > 0) return fail(CHECK_FIELDS, conflicts);

      await tx
        .update(tours)
        .set({
          ...tourColumns(data),
          publishedAt: data.status === "published" ? (current.publishedAt ?? new Date()) : current.publishedAt,
          updatedAt: new Date(),
        })
        .where(eq(tours.id, id));
      await replaceChildren(tx, id, data);

      const notes: string[] = [];
      if (current.status !== data.status) notes.push(data.status === "published" ? "đăng lên website" : "chuyển về bản nháp");
      if (current.slug !== data.slug) notes.push(`đổi đường dẫn /tours/${current.slug} thành /tours/${data.slug}`);
      await writeAudit(tx, viewer, {
        action: "tour.update",
        entityType: "tour",
        entityId: id,
        summary: `Sửa tour “${data.name}”${notes.length ? `: ${notes.join(", ")}` : ""}`,
      });
      const saved = await getTourEditorData(id, tx);
      return ok(saved!, "Đã lưu tour.");
    });
  } catch (error) {
    const fields = uniqueFieldErrors(uniqueViolation(error)?.constraint ?? "");
    if (!fields) throw error;
    result = fail(CHECK_FIELDS, fields);
  }
  if (result.ok) updateTag(CACHE_TAGS.tours);
  return result;
}

/** Nhân bản thành bản nháp: tên thêm "(bản sao)", đường dẫn mới, bỏ mã tour, không nổi bật. */
export async function duplicateTour(input: { id: string }): Promise<ActionResult<{ id: string }>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = tourIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult<{ id: string }>> => {
    const source = await tx.query.tours.findFirst({
      where: { id },
      with: {
        days: { orderBy: { dayNo: "asc" } },
        images: { orderBy: { sortOrder: "asc" } },
        departures: { orderBy: { departsOn: "asc" } },
      },
    });
    if (!source) return fail(NOT_FOUND);
    const taken = await tx.select({ slug: tours.slug }).from(tours);
    const slug = copySlug(source.slug, new Set(taken.map((t) => t.slug)));
    const name = `${source.name.slice(0, 185)} (bản sao)`;
    const [created] = await tx
      .insert(tours)
      .values({
        name,
        slug,
        code: null,
        subtitle: source.subtitle,
        summary: source.summary,
        introduction: source.introduction,
        closing: source.closing,
        category: source.category,
        durationDays: source.durationDays,
        nights: source.nights,
        route: source.route,
        destinations: source.destinations,
        priceMode: source.priceMode,
        priceFrom: source.priceFrom,
        currency: source.currency,
        hotels: source.hotels,
        inclusions: source.inclusions,
        exclusions: source.exclusions,
        terms: source.terms,
        coverImage: source.coverImage,
        coverAlt: source.coverAlt,
        catalogueUrl: source.catalogueUrl,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        status: "draft",
        featured: false,
        publishedAt: null,
        sortOrder: await nextSortOrder(tx),
      })
      .returning({ id: tours.id });
    const copyId = created!.id;
    await replaceChildren(tx, copyId, {
      days: source.days.map((d) => ({ title: d.title, activities: d.activities, image: d.image ?? "" })),
      images: source.images.map((i) => ({ url: i.url, caption: i.caption, kind: i.kind })),
      departures: source.departures.map((d) => ({ departsOn: d.departsOn, status: d.status, note: d.note })),
    });
    await writeAudit(tx, viewer, {
      action: "tour.duplicate",
      entityType: "tour",
      entityId: copyId,
      summary: `Nhân bản tour “${source.name}” thành bản nháp “${name}”`,
    });
    return ok({ id: copyId }, "Đã tạo bản sao ở dạng bản nháp.");
  });
  if (result.ok) updateTag(CACHE_TAGS.tours);
  return result;
}

/** Đăng hoặc ẩn tour khỏi website. */
export async function setTourStatus(input: { id: string; status: "draft" | "published" }): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = tourStatusSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, status } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [current] = await tx
      .select({ name: tours.name, status: tours.status, publishedAt: tours.publishedAt })
      .from(tours)
      .where(eq(tours.id, id))
      .for("update");
    if (!current) return fail(NOT_FOUND);
    if (current.status === status) return ok(undefined, status === "published" ? "Tour đã đang hiển thị." : "Tour đã là bản nháp.");
    await tx
      .update(tours)
      .set({ status, publishedAt: status === "published" ? (current.publishedAt ?? new Date()) : current.publishedAt })
      .where(eq(tours.id, id));
    await writeAudit(tx, viewer, {
      action: status === "published" ? "tour.publish" : "tour.unpublish",
      entityType: "tour",
      entityId: id,
      summary: status === "published" ? `Đăng tour “${current.name}” lên website` : `Ẩn tour “${current.name}” khỏi website`,
    });
    return ok(undefined, status === "published" ? `Đã đăng “${current.name}”.` : `Đã ẩn “${current.name}” khỏi website.`);
  });
  if (result.ok) updateTag(CACHE_TAGS.tours);
  return result;
}

/**
 * Đổi chỗ tour với tour liền trên hoặc liền dưới trong thứ tự hiển thị. Đánh số lại 0..n-1 để thứ tự
 * luôn liên tục; không đổi `updated_at` vì nội dung tour không đổi.
 */
export async function moveTour(input: { id: string; direction: "up" | "down" }): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = moveTourSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, direction } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const rows = await tx
      .select({ id: tours.id, name: tours.name, sortOrder: tours.sortOrder })
      .from(tours)
      .orderBy(asc(tours.sortOrder), asc(tours.name), asc(tours.id))
      .for("update");
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) return fail(NOT_FOUND);
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= rows.length) return ok(undefined, "Tour đã ở vị trí đầu hoặc cuối.");
    const order = [...rows];
    [order[index], order[target]] = [order[target]!, order[index]!];
    for (const [position, row] of order.entries()) {
      if (row.sortOrder === position) continue;
      await tx
        .update(tours)
        .set({ sortOrder: position, updatedAt: sql`${tours.updatedAt}` })
        .where(eq(tours.id, row.id));
    }
    const moved = rows[index]!;
    await writeAudit(tx, viewer, {
      action: "tour.reorder",
      entityType: "tour",
      entityId: id,
      summary: `Chuyển tour “${moved.name}” ${direction === "up" ? "lên" : "xuống"} vị trí ${target + 1}`,
    });
    return ok(undefined, `Đã chuyển “${moved.name}” ${direction === "up" ? "lên" : "xuống"} vị trí ${target + 1}.`);
  });
  if (result.ok) updateTag(CACHE_TAGS.tours);
  return result;
}

/** Xóa hẳn tour cùng lịch trình, ảnh, ngày khởi hành. Yêu cầu tư vấn cũ vẫn giữ tên tour. */
export async function deleteTour(input: { id: string }): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = tourIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [current] = await tx.select({ name: tours.name }).from(tours).where(eq(tours.id, id)).for("update");
    if (!current) return fail(NOT_FOUND);
    await tx.delete(tours).where(eq(tours.id, id));
    await writeAudit(tx, viewer, {
      action: "tour.delete",
      entityType: "tour",
      entityId: id,
      summary: `Xóa tour “${current.name}”`,
    });
    return ok(undefined, `Đã xóa “${current.name}”.`);
  });
  if (result.ok) updateTag(CACHE_TAGS.tours);
  return result;
}

import "server-only";
import { asc, count, eq, sql } from "drizzle-orm";
import { db, type DbClient } from "@/lib/db";
import { tourDays, tours } from "@/lib/db/schemas/catalog.schema";
import { matchesTourFilters, type TourListFilters } from "@/modules/tours/schemas/admin-list";
import { activitiesToLines, type TourFormValues } from "@/modules/tours/schemas/tour";

/** Đọc trực tiếp, không cache; chỉ gọi sau `requirePage("content")` hoặc `authorize("content")`. */

/** Mọi tour theo thứ tự hiển thị, kèm số ngày đã có lịch trình. Lọc trên danh sách vì chỉ vài chục tour. */
export async function listAdminTours(filters: TourListFilters) {
  const dayCount = db
    .select({ tourId: tourDays.tourId, n: count().as("n") })
    .from(tourDays)
    .groupBy(tourDays.tourId)
    .as("day_count");
  const rows = await db
    .select({
      id: tours.id,
      slug: tours.slug,
      code: tours.code,
      name: tours.name,
      route: tours.route,
      category: tours.category,
      durationDays: tours.durationDays,
      nights: tours.nights,
      priceMode: tours.priceMode,
      priceFrom: tours.priceFrom,
      currency: tours.currency,
      coverImage: tours.coverImage,
      coverAlt: tours.coverAlt,
      status: tours.status,
      featured: tours.featured,
      updatedAt: tours.updatedAt,
      dayCount: sql<number>`coalesce(${dayCount.n}, 0)`.mapWith(Number),
    })
    .from(tours)
    .leftJoin(dayCount, eq(dayCount.tourId, tours.id))
    .orderBy(asc(tours.sortOrder), asc(tours.name), asc(tours.id));
  return {
    total: rows.length,
    rows: rows
      .map((row, index) => ({ ...row, position: index + 1, isFirst: index === 0, isLast: index === rows.length - 1 }))
      .filter((row) => matchesTourFilters(row, filters)),
  };
}
export type AdminTourRow = Awaited<ReturnType<typeof listAdminTours>>["rows"][number];

/** Dữ liệu cho trang sửa tour; `null` khi không có. */
export async function getTourEditorData(id: string, client: DbClient = db) {
  const tour = await client.query.tours.findFirst({
    where: { id },
    with: {
      days: { orderBy: { dayNo: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      departures: { orderBy: { departsOn: "asc" } },
    },
  });
  if (!tour) return null;
  const values: TourFormValues = {
    name: tour.name,
    slug: tour.slug,
    code: tour.code ?? "",
    category: tour.category,
    durationDays: tour.durationDays,
    nights: tour.nights,
    destinations: tour.destinations,
    route: tour.route,
    subtitle: tour.subtitle,
    summary: tour.summary,
    introduction: tour.introduction,
    closing: tour.closing,
    priceMode: tour.priceMode,
    priceFrom: tour.priceFrom,
    currency: tour.currency,
    inclusions: tour.inclusions,
    exclusions: tour.exclusions,
    terms: tour.terms,
    hotels: tour.hotels,
    departures: tour.departures.map((d) => ({ departsOn: d.departsOn, status: d.status, note: d.note })),
    days: tour.days.map((d) => ({ title: d.title, activities: activitiesToLines(d.activities), image: d.image ?? "" })),
    coverImage: tour.coverImage,
    coverAlt: tour.coverAlt,
    images: tour.images.map((image) => ({ url: image.url, caption: image.caption, kind: image.kind })),
    status: tour.status,
    featured: tour.featured,
    seoTitle: tour.seoTitle,
    seoDescription: tour.seoDescription,
    catalogueUrl: tour.catalogueUrl ?? "",
  };
  return {
    id: tour.id,
    /** Trạng thái và đường dẫn đã lưu (khác giá trị đang sửa trong form). */
    savedSlug: tour.slug,
    savedStatus: tour.status,
    updatedAt: tour.updatedAt.toISOString(),
    values,
  };
}
export type TourEditorData = NonNullable<Awaited<ReturnType<typeof getTourEditorData>>>;

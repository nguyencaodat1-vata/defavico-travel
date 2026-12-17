import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";

/** Dữ liệu một thẻ tour trong danh sách. */
const cardColumns = {
  id: true, slug: true, code: true, name: true, summary: true, category: true, durationDays: true, nights: true,
  destinations: true, priceMode: true, priceFrom: true, currency: true, coverImage: true, coverAlt: true, featured: true,
} as const;

/** Mọi tour đang hiển thị, theo thứ tự nhân viên sắp. Vài chục tour nên lọc ngay trên danh sách này. */
export async function getPublishedTours() {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.tours);
  return db.query.tours.findMany({
    columns: cardColumns,
    where: { status: "published" },
    orderBy: { sortOrder: "asc", name: "asc" },
  });
}
export type TourCardData = Awaited<ReturnType<typeof getPublishedTours>>[number];

/** Chi tiết tour đang hiển thị, `null` khi không có hoặc còn là bản nháp. */
export async function getPublishedTour(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.tours);
  const tour = await db.query.tours.findFirst({
    where: { slug, status: "published" },
    with: {
      days: { orderBy: { dayNo: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      departures: { where: { status: { ne: "cancelled" } }, orderBy: { departsOn: "asc" } },
    },
  });
  return tour ?? null;
}
export type TourDetail = NonNullable<Awaited<ReturnType<typeof getPublishedTour>>>;

/** Lộ trình và tiêu đề từng ngày của tour đang hiển thị, chỉ để tìm kiếm (`Venice`, `London`…). */
export async function getTourSearchDetails() {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.tours);
  const rows = await db.query.tours.findMany({
    columns: { id: true, route: true },
    where: { status: "published" },
    with: { days: { columns: { title: true }, orderBy: { dayNo: "asc" } } },
  });
  return Object.fromEntries(rows.map((row) => [row.id, { route: row.route, dayTitles: row.days.map((day) => day.title) }]));
}

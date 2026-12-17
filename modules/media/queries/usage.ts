import "server-only";
import { asc, eq, sql, type SQLWrapper } from "drizzle-orm";
import type { DbClient } from "@/lib/db";
import { partners, posts, serviceImages, services, tourDays, tourImages, tours } from "@/lib/db/schemas/catalog.schema";
import { siteSections } from "@/lib/db/schemas/site.schema";
import type { MediaUsage } from "@/modules/media/schemas/media";
import { SECTION_LABELS, type SectionKey } from "@/modules/site-content/schemas/sections";

/** Cột chứa khóa ảnh, dù lưu dạng `/media/<khóa>` hay URL đầy đủ của R2. */
const contains = (column: SQLWrapper, key: string) => sql`strpos(${column}, ${key}) > 0`;

/**
 * Mọi chỗ đang dùng ảnh có khóa `key`: tour (ảnh bìa, bộ ảnh, lịch trình), dịch vụ, cẩm nang (kể cả
 * ảnh chèn trong bài), đối tác và nội dung website.
 */
export async function findMediaUsages(client: DbClient, key: string): Promise<MediaUsage[]> {
  const [covers, gallery, days, serviceRows, serviceGallery, postRows, partnerRows, sections] = await Promise.all([
    client.select({ id: tours.id, name: tours.name }).from(tours).where(contains(tours.coverImage, key)).orderBy(asc(tours.name)),
    client
      .selectDistinct({ id: tours.id, name: tours.name })
      .from(tourImages)
      .innerJoin(tours, eq(tours.id, tourImages.tourId))
      .where(contains(tourImages.url, key))
      .orderBy(asc(tours.name)),
    client
      .select({ id: tours.id, name: tours.name, dayNo: tourDays.dayNo })
      .from(tourDays)
      .innerJoin(tours, eq(tours.id, tourDays.tourId))
      .where(contains(tourDays.image, key))
      .orderBy(asc(tours.name), asc(tourDays.dayNo)),
    client
      .select({ id: services.id, title: services.title })
      .from(services)
      .where(sql`${contains(services.image, key)} or ${contains(services.body, key)}`),
    client
      .selectDistinct({ id: services.id, title: services.title })
      .from(serviceImages)
      .innerJoin(services, eq(services.id, serviceImages.serviceId))
      .where(contains(serviceImages.url, key)),
    client
      .select({ id: posts.id, title: posts.title })
      .from(posts)
      .where(sql`${contains(posts.image, key)} or ${contains(posts.body, key)}`),
    client.select({ id: partners.id, name: partners.name }).from(partners).where(contains(partners.logo, key)),
    client.select({ key: siteSections.key }).from(siteSections).where(contains(sql`${siteSections.data}::text`, key)),
  ]);

  return [
    ...covers.map((t) => ({ label: `Tour “${t.name}”: ảnh bìa`, href: `/admin/tour/${t.id}` })),
    ...gallery.map((t) => ({ label: `Tour “${t.name}”: bộ ảnh`, href: `/admin/tour/${t.id}` })),
    ...days.map((t) => ({ label: `Tour “${t.name}”: lịch trình ngày ${t.dayNo}`, href: `/admin/tour/${t.id}` })),
    ...serviceRows.map((s) => ({ label: `Dịch vụ “${s.title}”`, href: "/admin/dich-vu" })),
    ...serviceGallery.map((s) => ({ label: `Dịch vụ “${s.title}”: ảnh minh họa`, href: "/admin/dich-vu" })),
    ...postRows.map((p) => ({ label: `Cẩm nang “${p.title}”`, href: "/admin/cam-nang" })),
    ...partnerRows.map((p) => ({ label: `Đối tác “${p.name}”`, href: "/admin/doi-tac" })),
    ...sections.map((s) => ({
      label: `Nội dung website: ${SECTION_LABELS[s.key as SectionKey] ?? s.key}`,
      href: "/admin/noi-dung",
    })),
  ];
}

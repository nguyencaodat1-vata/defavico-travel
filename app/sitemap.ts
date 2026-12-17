import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { posts, services, tours } from "@/lib/db/schemas/catalog.schema";
import { absoluteUrl } from "@/lib/site/url";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

/** Trang tĩnh công khai. Trang pháp lý chỉ vào sơ đồ khi đã bật hiển thị. */
const STATIC_PAGES = ["/", "/tours", "/dich-vu", "/cam-nang", "/gioi-thieu", "/doi-tac", "/lien-he", "/tu-van"];
const LEGAL_PAGES = [
  { key: "legalNotice", path: "/thong-tin-phap-ly" },
  { key: "privacy", path: "/chinh-sach-bao-mat" },
  { key: "terms", path: "/dieu-khoan" },
] as const;

async function getContentEntries() {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.tours, CACHE_TAGS.services, CACHE_TAGS.posts, CACHE_TAGS.site);
  const [tourRows, serviceRows, postRows, content] = await Promise.all([
    db.select({ slug: tours.slug, updatedAt: tours.updatedAt }).from(tours).where(eq(tours.status, "published")),
    db.select({ slug: services.slug, updatedAt: services.updatedAt }).from(services).where(eq(services.status, "published")),
    db.select({ slug: posts.slug, updatedAt: posts.updatedAt }).from(posts).where(eq(posts.status, "published")),
    getSiteContent(),
  ]);
  return { tourRows, serviceRows, postRows, content };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { tourRows, serviceRows, postRows, content } = await getContentEntries();
  return [
    ...STATIC_PAGES.map((path) => ({ url: absoluteUrl(path) })),
    ...tourRows.map((row) => ({ url: absoluteUrl(`/tours/${row.slug}`), lastModified: row.updatedAt })),
    ...serviceRows.map((row) => ({ url: absoluteUrl(`/dich-vu/${row.slug}`), lastModified: row.updatedAt })),
    ...postRows.map((row) => ({ url: absoluteUrl(`/cam-nang/${row.slug}`), lastModified: row.updatedAt })),
    ...LEGAL_PAGES.filter((page) => content[page.key].published).map((page) => ({ url: absoluteUrl(page.path) })),
  ];
}

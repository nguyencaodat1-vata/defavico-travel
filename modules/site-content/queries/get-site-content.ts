import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { siteSections } from "@/lib/db/schemas/site.schema";
import { SECTION_KEYS, SECTION_SCHEMAS, type SiteContent } from "@/modules/site-content/schemas/sections";

/** Đọc mọi khu vực nội dung, không cache. Thiếu hoặc sai schema → ném lỗi (chạy lại `bun run db:seed`). */
export async function readSiteContent(): Promise<SiteContent> {
  const rows = await db.select({ key: siteSections.key, data: siteSections.data }).from(siteSections);
  const byKey = new Map(rows.map((row) => [row.key, row.data]));
  return Object.fromEntries(SECTION_KEYS.map((key) => [key, SECTION_SCHEMAS[key].parse(byKey.get(key))])) as SiteContent;
}

/** Nội dung chung cho trang khách, có cache. */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.site);
  return readSiteContent();
}

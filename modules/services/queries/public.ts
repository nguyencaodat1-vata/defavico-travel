import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";

/** Dịch vụ đang hiển thị, kèm ảnh minh họa. */
export async function getPublishedServices() {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.services);
  return db.query.services.findMany({
    where: { status: "published" },
    orderBy: { sortOrder: "asc", title: "asc" },
    with: { images: { orderBy: { sortOrder: "asc" } } },
  });
}
export type PublicService = Awaited<ReturnType<typeof getPublishedServices>>[number];

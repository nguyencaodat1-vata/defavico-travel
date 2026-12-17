import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { partners } from "@/lib/db/schemas/catalog.schema";

export async function getPublishedPartners() {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.partners);
  return db.select().from(partners).where(eq(partners.status, "published")).orderBy(asc(partners.sortOrder), asc(partners.name));
}
export type PublicPartner = Awaited<ReturnType<typeof getPublishedPartners>>[number];

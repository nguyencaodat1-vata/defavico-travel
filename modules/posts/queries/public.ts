import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schemas/catalog.schema";

/** Bài viết đang hiển thị, mới nhất trước; bài cũ chưa rõ ngày đăng xếp sau. */
export async function getPublishedPosts() {
  "use cache";
  cacheLife("days");
  cacheTag(CACHE_TAGS.posts);
  return db.select().from(posts).where(eq(posts.status, "published")).orderBy(sql`${posts.publishedAt} desc nulls last`, desc(posts.createdAt));
}
export type PublicPost = Awaited<ReturnType<typeof getPublishedPosts>>[number];

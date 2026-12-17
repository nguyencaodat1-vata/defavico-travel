import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schemas/catalog.schema";
import { isUuid } from "@/modules/site-content/lib/validators";

export type AdminPostRow = {
  id: string;
  slug: string;
  title: string;
  topic: string;
  image: string;
  status: "draft" | "published";
  publishedAt: Date | null;
  updatedAt: Date;
};

/** Bài sửa gần nhất lên đầu. */
export async function listAdminPosts(): Promise<AdminPostRow[]> {
  return db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      topic: posts.topic,
      image: posts.image,
      status: posts.status,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .orderBy(desc(posts.updatedAt), desc(posts.id));
}

export async function getAdminPost(id: string) {
  if (!isUuid(id)) return null;
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return post ?? null;
}

/** Chủ đề đã dùng, để gợi ý khi nhập. */
export async function listPostTopics(): Promise<string[]> {
  const rows = await db.selectDistinct({ topic: posts.topic }).from(posts).orderBy(posts.topic);
  return rows.map((r) => r.topic).filter(Boolean);
}

"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { type ActionResult, fail, failFromZod, ok } from "@/lib/action-result";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schemas/catalog.schema";
import { writeAudit } from "@/modules/audit/lib/write";
import { authorize, FORBIDDEN_MESSAGE } from "@/modules/auth/lib/session";
import { createPostSchema, postIdSchema, postStatusSchema, updatePostSchema } from "@/modules/posts/schemas/post";
import { CONFLICT_MESSAGE, isUniqueViolation, SLUG_TAKEN_MESSAGE, unchangedSince } from "@/modules/site-content/lib/concurrency";

const NOT_FOUND = "Không tìm thấy bài viết. Hãy tải lại trang.";
const NEEDS_BODY = "Bài viết cần có nội dung trước khi hiển thị.";
const SLUG_ERROR = fail("Vui lòng kiểm tra các ô được đánh dấu.", { slug: SLUG_TAKEN_MESSAGE });

type Saved = { id: string; updatedAt: string; publishedAt: string | null };

function done() {
  updateTag(CACHE_TAGS.posts);
  refresh();
}

/**
 * `published_at` chỉ đặt khi bài chuyển từ nháp sang hiển thị lần đầu; ẩn rồi hiện lại không đổi ngày.
 * Bài chuyển từ website cũ không có ngày đăng: sửa nội dung không được tự gán ngày cho chúng.
 */
const firstPublishAt = sql`case when ${posts.status} = 'draft' then coalesce(${posts.publishedAt}, now()) else ${posts.publishedAt} end`;

export async function createPost(input: unknown): Promise<ActionResult<Saved>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = createPostSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const fields = parsed.data;

  try {
    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(posts)
        .values({ ...fields, publishedAt: fields.status === "published" ? new Date() : null })
        .returning({ id: posts.id, updatedAt: posts.updatedAt, publishedAt: posts.publishedAt });
      await writeAudit(tx, viewer, { action: "post.create", entityType: "post", entityId: row!.id, summary: `Tạo bài "${fields.title}"` });
      return row!;
    });
    done();
    return ok({ id: created.id, updatedAt: created.updatedAt.toISOString(), publishedAt: created.publishedAt?.toISOString() ?? null }, "Đã tạo bài viết.");
  } catch (error) {
    if (isUniqueViolation(error)) return SLUG_ERROR;
    throw error;
  }
}

export async function updatePost(input: unknown): Promise<ActionResult<Saved>> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = updatePostSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, updatedAt, ...fields } = parsed.data;

  try {
    const result = await db.transaction(async (tx): Promise<ActionResult<Saved>> => {
      const [row] = await tx
        .update(posts)
        .set({ ...fields, updatedAt: new Date(), ...(fields.status === "published" ? { publishedAt: firstPublishAt } : {}) })
        .where(and(eq(posts.id, id), unchangedSince(posts.updatedAt, updatedAt)))
        .returning({ updatedAt: posts.updatedAt, publishedAt: posts.publishedAt });
      if (!row) {
        const [exists] = await tx.select({ id: posts.id }).from(posts).where(eq(posts.id, id));
        return fail(exists ? CONFLICT_MESSAGE : NOT_FOUND);
      }
      await writeAudit(tx, viewer, { action: "post.update", entityType: "post", entityId: id, summary: `Sửa bài "${fields.title}"` });
      return ok({ id, updatedAt: row.updatedAt.toISOString(), publishedAt: row.publishedAt?.toISOString() ?? null }, "Đã lưu bài viết.");
    });
    if (result.ok) done();
    return result;
  } catch (error) {
    if (isUniqueViolation(error)) return SLUG_ERROR;
    throw error;
  }
}

export async function setPostStatus(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = postStatusSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id, status, updatedAt } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [row] = await tx
      .update(posts)
      .set({ status, updatedAt: new Date(), ...(status === "published" ? { publishedAt: firstPublishAt } : {}) })
      .where(and(eq(posts.id, id), unchangedSince(posts.updatedAt, updatedAt), status === "draft" ? undefined : sql`btrim(${posts.body}) <> ''`))
      .returning({ title: posts.title });
    if (!row) {
      const [current] = await tx.select({ body: posts.body }).from(posts).where(eq(posts.id, id));
      if (!current) return fail(NOT_FOUND);
      return fail(status === "published" && !current.body.trim() ? NEEDS_BODY : CONFLICT_MESSAGE);
    }
    await writeAudit(tx, viewer, {
      action: status === "published" ? "post.publish" : "post.unpublish",
      entityType: "post",
      entityId: id,
      summary: `${status === "published" ? "Hiển thị" : "Ẩn"} bài "${row.title}"`,
    });
    return ok(undefined, status === "published" ? `Đã hiển thị "${row.title}".` : `Đã ẩn "${row.title}".`);
  });
  if (result.ok) done();
  return result;
}

export async function deletePost(input: unknown): Promise<ActionResult> {
  const viewer = await authorize("content");
  if (!viewer) return fail(FORBIDDEN_MESSAGE);
  const parsed = postIdSchema.safeParse(input);
  if (!parsed.success) return failFromZod(parsed.error);
  const { id } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [row] = await tx.delete(posts).where(eq(posts.id, id)).returning({ title: posts.title });
    if (!row) return fail(NOT_FOUND);
    await writeAudit(tx, viewer, { action: "post.delete", entityType: "post", entityId: id, summary: `Xóa bài "${row.title}"` });
    return ok(undefined, `Đã xóa "${row.title}".`);
  });
  if (result.ok) done();
  return result;
}

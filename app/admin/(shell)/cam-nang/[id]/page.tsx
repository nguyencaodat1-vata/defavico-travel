import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminPostForm } from "@/modules/posts/components/admin-post-form";
import { getAdminPost, listPostTopics } from "@/modules/posts/queries/admin";

export const metadata: Metadata = { title: "Sửa bài viết" };

export default function EditPostPage({ params }: PageProps<"/admin/cam-nang/[id]">) {
  return (
    <AdminBoundary>
      <EditPostContent params={params} />
    </AdminBoundary>
  );
}

async function EditPostContent({ params }: { params: PageProps<"/admin/cam-nang/[id]">["params"] }) {
  await requirePage("content");
  const { id } = await params;
  const [post, topics] = await Promise.all([getAdminPost(id), listPostTopics()]);
  if (!post) notFound();
  const { slug, title, topic, summary, body, image, imageAlt, status, seoTitle, seoDescription } = post;
  return (
    <AdminPage title={title} description="Sửa bài viết. Thay đổi hiện trên website ngay sau khi lưu nếu bài đang hiển thị.">
      <AdminPostForm
        key={id}
        topics={topics}
        existing={{
          id,
          updatedAt: post.updatedAt.toISOString(),
          publishedAt: post.publishedAt?.toISOString() ?? null,
          values: { slug, title, topic, summary, body, image, imageAlt, status, seoTitle, seoDescription },
        }}
      />
    </AdminPage>
  );
}

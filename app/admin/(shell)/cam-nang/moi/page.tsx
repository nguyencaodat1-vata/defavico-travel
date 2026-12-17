import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminPostForm } from "@/modules/posts/components/admin-post-form";
import { listPostTopics } from "@/modules/posts/queries/admin";

export const metadata: Metadata = { title: "Viết bài mới" };

export default function NewPostPage() {
  return (
    <AdminBoundary>
      <NewPostContent />
    </AdminBoundary>
  );
}

async function NewPostContent() {
  await requirePage("content");
  return (
    <AdminPage title="Viết bài mới" description="Bài mới ở dạng bản nháp cho đến khi bạn chọn hiển thị.">
      <AdminPostForm topics={await listPostTopics()} />
    </AdminPage>
  );
}

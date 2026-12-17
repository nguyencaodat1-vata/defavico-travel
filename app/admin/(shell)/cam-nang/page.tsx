import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminPostList } from "@/modules/posts/components/admin-post-list";
import { listAdminPosts } from "@/modules/posts/queries/admin";
import { AdminListFilter, parseListParams } from "@/modules/site-content/components/admin-list-filter";
import { AdminLinkButton } from "@/modules/site-content/components/admin-link-button";

export const metadata: Metadata = { title: "Cẩm nang" };

export default function PostsPage({ searchParams }: PageProps<"/admin/cam-nang">) {
  return (
    <AdminBoundary>
      <PostsContent searchParams={searchParams} />
    </AdminBoundary>
  );
}

async function PostsContent({ searchParams }: { searchParams: PageProps<"/admin/cam-nang">["searchParams"] }) {
  await requirePage("content");
  const filter = parseListParams(await searchParams);
  const rows = await listAdminPosts();
  return (
    <AdminPage
      title="Cẩm nang"
      description="Bài viết trên trang cẩm nang. Bài chỉ hiện trên website khi ở trạng thái Đang hiển thị."
      actions={
        <AdminLinkButton href="/admin/cam-nang/moi">
          <PlusIcon data-icon="inline-start" />
          Viết bài mới
        </AdminLinkButton>
      }
    >
      <AdminListFilter q={filter.q} status={filter.status} placeholder="Tìm theo tiêu đề, chủ đề hoặc đường dẫn" />
      <AdminPostList rows={rows} filter={filter} />
    </AdminPage>
  );
}

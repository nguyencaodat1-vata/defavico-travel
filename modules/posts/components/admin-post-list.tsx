import { deletePost, setPostStatus } from "@/modules/posts/actions/post";
import { type AdminPostRow } from "@/modules/posts/queries/admin";
import { filterRows } from "@/modules/site-content/lib/filter-rows";
import { AdminEntityList } from "@/modules/site-content/components/admin-entity-list";
import type { StatusFilter } from "@/modules/site-content/components/admin-list-filter";
import { formatDate } from "@/modules/audit/lib/format";

export function AdminPostList({ rows, filter }: { rows: AdminPostRow[]; filter: { q: string; status: StatusFilter } }) {
  const shown = filterRows(rows, filter, (row) => `${row.title} ${row.topic} ${row.slug}`);
  return (
    <AdminEntityList
      rows={shown.map((row, index) => ({
        id: row.id,
        title: row.title,
        details: [row.topic, row.publishedAt ? `Đăng ${formatDate(row.publishedAt)}` : ""].filter(Boolean),
        image: row.image,
        status: row.status,
        updatedAt: row.updatedAt,
        index,
      }))}
      total={rows.length}
      noun="bài viết"
      basePath="/admin/cam-nang"
      setStatus={setPostStatus}
      remove={deletePost}
      emptyHint="Chưa có bài viết nào. Bấm Viết bài mới để bắt đầu."
    />
  );
}

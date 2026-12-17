import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { MediaLibrary } from "@/modules/media/components/media-library";
import { listMedia } from "@/modules/media/queries/admin";
import { mediaHref, parseMediaParams } from "@/modules/media/schemas/media";

export const metadata: Metadata = { title: "Thư viện ảnh" };

const PAGE_SIZE = 40;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function MediaPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminBoundary>
      <MediaContent searchParams={searchParams} />
    </AdminBoundary>
  );
}

async function MediaContent({ searchParams }: { searchParams: SearchParams }) {
  await requirePage("content");
  const { q, page } = parseMediaParams(await searchParams);
  const { items, total, pageCount } = await listMedia({ q, page, pageSize: PAGE_SIZE });
  if (page > pageCount) redirect(mediaHref({ q, page: pageCount }));
  return (
    <AdminPage title="Thư viện ảnh" description="Ảnh đã tải lên, dùng lại được ở tour, dịch vụ, cẩm nang và nội dung website.">
      <MediaLibrary items={items} total={total} page={page} pageCount={pageCount} q={q} />
    </AdminPage>
  );
}

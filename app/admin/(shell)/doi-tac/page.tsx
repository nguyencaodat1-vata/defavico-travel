import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminPartnerList } from "@/modules/partners/components/admin-partner-list";
import { listAdminPartners } from "@/modules/partners/queries/admin";
import { AdminListFilter, parseListParams } from "@/modules/site-content/components/admin-list-filter";
import { AdminLinkButton } from "@/modules/site-content/components/admin-link-button";

export const metadata: Metadata = { title: "Đối tác" };

export default function PartnersPage({ searchParams }: PageProps<"/admin/doi-tac">) {
  return (
    <AdminBoundary>
      <PartnersContent searchParams={searchParams} />
    </AdminBoundary>
  );
}

async function PartnersContent({ searchParams }: { searchParams: PageProps<"/admin/doi-tac">["searchParams"] }) {
  await requirePage("content");
  const filter = parseListParams(await searchParams);
  const rows = await listAdminPartners();
  return (
    <AdminPage
      title="Đối tác"
      description="Đơn vị đồng hành hiện trên trang đối tác. Thứ tự ở đây là thứ tự trên website."
      actions={
        <AdminLinkButton href="/admin/doi-tac/moi">
          <PlusIcon data-icon="inline-start" />
          Thêm đối tác
        </AdminLinkButton>
      }
    >
      <AdminListFilter q={filter.q} status={filter.status} placeholder="Tìm theo tên hoặc website" />
      <AdminPartnerList rows={rows} filter={filter} />
    </AdminPage>
  );
}

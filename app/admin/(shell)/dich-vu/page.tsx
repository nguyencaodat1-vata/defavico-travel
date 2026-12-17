import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminServiceList } from "@/modules/services/components/admin-service-list";
import { listAdminServices } from "@/modules/services/queries/admin";
import { AdminListFilter, parseListParams } from "@/modules/site-content/components/admin-list-filter";
import { AdminLinkButton } from "@/modules/site-content/components/admin-link-button";

export const metadata: Metadata = { title: "Dịch vụ" };

export default function ServicesPage({ searchParams }: PageProps<"/admin/dich-vu">) {
  return (
    <AdminBoundary>
      <ServicesContent searchParams={searchParams} />
    </AdminBoundary>
  );
}

async function ServicesContent({ searchParams }: { searchParams: PageProps<"/admin/dich-vu">["searchParams"] }) {
  await requirePage("content");
  const filter = parseListParams(await searchParams);
  const rows = await listAdminServices();
  return (
    <AdminPage
      title="Dịch vụ"
      description="Dịch vụ hỗ trợ ngoài tour: visa, xe, vé tham quan... Thứ tự ở đây là thứ tự trên website."
      actions={
        <AdminLinkButton href="/admin/dich-vu/moi">
          <PlusIcon data-icon="inline-start" />
          Thêm dịch vụ
        </AdminLinkButton>
      }
    >
      <AdminListFilter q={filter.q} status={filter.status} placeholder="Tìm theo tên, nhóm hoặc đường dẫn" />
      <AdminServiceList rows={rows} filter={filter} />
    </AdminPage>
  );
}

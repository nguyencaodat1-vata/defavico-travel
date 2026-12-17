import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminPartnerForm } from "@/modules/partners/components/admin-partner-form";
import { getAdminPartner } from "@/modules/partners/queries/admin";

export const metadata: Metadata = { title: "Sửa đối tác" };

export default function EditPartnerPage({ params }: PageProps<"/admin/doi-tac/[id]">) {
  return (
    <AdminBoundary>
      <EditPartnerContent params={params} />
    </AdminBoundary>
  );
}

async function EditPartnerContent({ params }: { params: PageProps<"/admin/doi-tac/[id]">["params"] }) {
  await requirePage("content");
  const { id } = await params;
  const partner = await getAdminPartner(id);
  if (!partner) notFound();
  const { name, logo, url, description, status } = partner;
  return (
    <AdminPage title={name} description="Sửa đối tác. Thay đổi hiện trên website ngay sau khi lưu nếu đối tác đang hiển thị.">
      <AdminPartnerForm key={id} existing={{ id, updatedAt: partner.updatedAt.toISOString(), values: { name, logo, url, description, status } }} />
    </AdminPage>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminServiceForm } from "@/modules/services/components/admin-service-form";
import { getAdminService } from "@/modules/services/queries/admin";

export const metadata: Metadata = { title: "Sửa dịch vụ" };

export default function EditServicePage({ params }: PageProps<"/admin/dich-vu/[id]">) {
  return (
    <AdminBoundary>
      <EditServiceContent params={params} />
    </AdminBoundary>
  );
}

async function EditServiceContent({ params }: { params: PageProps<"/admin/dich-vu/[id]">["params"] }) {
  await requirePage("content");
  const { id } = await params;
  const service = await getAdminService(id);
  if (!service) notFound();
  const { images, slug, title, topic, summary, body, image, status } = service;
  return (
    <AdminPage title={title} description="Sửa dịch vụ. Thay đổi hiện trên website ngay sau khi lưu nếu dịch vụ đang hiển thị.">
      <AdminServiceForm
        key={id}
        existing={{ id, updatedAt: service.updatedAt.toISOString(), values: { slug, title, topic, summary, body, image, status, images } }}
      />
    </AdminPage>
  );
}

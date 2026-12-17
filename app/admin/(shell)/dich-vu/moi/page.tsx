import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminServiceForm } from "@/modules/services/components/admin-service-form";

export const metadata: Metadata = { title: "Thêm dịch vụ" };

export default function NewServicePage() {
  return (
    <AdminBoundary>
      <NewServiceContent />
    </AdminBoundary>
  );
}

async function NewServiceContent() {
  await requirePage("content");
  return (
    <AdminPage title="Thêm dịch vụ" description="Dịch vụ mới ở dạng bản nháp cho đến khi bạn chọn hiển thị.">
      <AdminServiceForm />
    </AdminPage>
  );
}

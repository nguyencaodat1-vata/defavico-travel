import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminPartnerForm } from "@/modules/partners/components/admin-partner-form";

export const metadata: Metadata = { title: "Thêm đối tác" };

export default function NewPartnerPage() {
  return (
    <AdminBoundary>
      <NewPartnerContent />
    </AdminBoundary>
  );
}

async function NewPartnerContent() {
  await requirePage("content");
  return (
    <AdminPage title="Thêm đối tác" description="Đối tác mới ở dạng bản nháp cho đến khi bạn chọn hiển thị.">
      <AdminPartnerForm />
    </AdminPage>
  );
}

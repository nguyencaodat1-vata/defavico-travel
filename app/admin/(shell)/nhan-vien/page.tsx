import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { CreateStaffDialog } from "@/modules/staff/components/create-staff-dialog";
import { StaffList } from "@/modules/staff/components/staff-list";
import { listStaff } from "@/modules/staff/queries/list-staff";

export const metadata: Metadata = { title: "Nhân viên" };

export default function StaffPage() {
  return (
    <AdminBoundary>
      <StaffContent />
    </AdminBoundary>
  );
}

async function StaffContent() {
  const viewer = await requirePage("staff");
  const staff = await listStaff();
  return (
    <AdminPage
      title="Nhân viên"
      description="Tài khoản đăng nhập trang quản trị. Khóa tài khoản thay vì xóa để giữ lịch sử thao tác."
      actions={<CreateStaffDialog />}
    >
      <StaffList staff={staff} viewerId={viewer.id} />
    </AdminPage>
  );
}

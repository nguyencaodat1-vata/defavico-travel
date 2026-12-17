import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminSidebarBody, AdminSidebarSkeleton } from "@/components/admin/admin-sidebar";
import { can, PERMISSIONS, ROLE_LABELS } from "@/modules/auth/lib/permissions";
import { getViewer } from "@/modules/auth/lib/session";
import { countNewInquiries } from "@/modules/staff/queries/overview";

/**
 * Khung các trang quản trị. KHÔNG phải lớp bảo mật: mỗi trang tự gọi `requirePage`. Phần đọc phiên
 * nằm trong `<Suspense>` để nội dung trang không phải chờ.
 */
export default function AdminShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell
      sidebar={
        <Suspense fallback={<AdminSidebarSkeleton />}>
          <ViewerSidebar />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}

async function ViewerSidebar() {
  const viewer = await getViewer();
  if (!viewer) return <AdminSidebarSkeleton />;
  const permissions = PERMISSIONS.filter((p) => can(viewer.role, p));
  const inquiriesNew = can(viewer.role, "inquiries") ? await countNewInquiries() : 0;
  return (
    <AdminSidebarBody
      viewer={{ name: viewer.name, email: viewer.email, roleLabel: ROLE_LABELS[viewer.role] }}
      permissions={permissions}
      badges={{ inquiriesNew }}
    />
  );
}

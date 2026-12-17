import type { Metadata } from "next";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { can } from "@/modules/auth/lib/permissions";
import { requirePage } from "@/modules/auth/lib/session";
import { ContentOverviewSection, InquiryOverviewSection } from "@/modules/staff/components/dashboard";
import { getContentOverview, getInquiryOverview } from "@/modules/staff/queries/overview";

export const metadata: Metadata = { title: "Tổng quan" };

export default function AdminHomePage() {
  return (
    <AdminBoundary>
      <Dashboard />
    </AdminBoundary>
  );
}

async function Dashboard() {
  const viewer = await requirePage();
  const showInquiries = can(viewer.role, "inquiries");
  const showContent = can(viewer.role, "content");
  const [inquiryData, contentData] = await Promise.all([
    showInquiries ? getInquiryOverview() : null,
    showContent ? getContentOverview() : null,
  ]);
  const now = new Date();

  return (
    <AdminPage title="Tổng quan" description={`Xin chào, ${viewer.name}.`}>
      <div className="grid gap-10">
        {inquiryData && <InquiryOverviewSection data={inquiryData} now={now} />}
        {contentData && <ContentOverviewSection data={contentData} canEditSite={can(viewer.role, "settings")} />}
        {!inquiryData && !contentData && (
          <p className="text-sm text-muted-foreground">Tài khoản của bạn chưa được giao khu vực nào.</p>
        )}
      </div>
    </AdminPage>
  );
}

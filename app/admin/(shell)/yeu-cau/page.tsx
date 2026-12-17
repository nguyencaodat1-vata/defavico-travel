import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { InquiryInbox } from "@/modules/inquiries/components/inquiry-inbox";
import { canManageInquiryData } from "@/modules/inquiries/lib/access";
import { inboxHref, parseInboxParams } from "@/modules/inquiries/lib/inbox-params";
import { listInquiries } from "@/modules/inquiries/queries/admin";

export const metadata: Metadata = { title: "Yêu cầu tư vấn" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function InquiriesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminBoundary>
      <InboxContent searchParams={searchParams} />
    </AdminBoundary>
  );
}

async function InboxContent({ searchParams }: { searchParams: SearchParams }) {
  const viewer = await requirePage("inquiries");
  const filters = parseInboxParams(await searchParams);
  const data = await listInquiries({ ...filters, query: "" }, viewer.id);
  if (data.page !== filters.page) redirect(inboxHref({ ...filters, page: data.page }));
  const canExport = canManageInquiryData(viewer.role);
  return (
    <AdminPage
      title="Yêu cầu tư vấn"
      description={
        canExport
          ? "Yêu cầu khách gửi từ website, mới nhất ở trên. Bản CSV chứa dữ liệu cá nhân của khách: chỉ lưu ở nơi an toàn."
          : "Yêu cầu khách gửi từ website, mới nhất ở trên."
      }
    >
      <InquiryInbox initial={data} canExport={canExport} />
    </AdminPage>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { AuditList, AuditPagination, AuditTypeFilter } from "@/modules/audit/components/audit-log";
import { auditHref, parseAuditParams } from "@/modules/audit/lib/labels";
import { listAuditLogs, listAuditTypes } from "@/modules/audit/queries/list-audit";
import { requirePage } from "@/modules/auth/lib/session";

export const metadata: Metadata = { title: "Nhật ký" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AuditPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminBoundary>
      <AuditContent searchParams={searchParams} />
    </AdminBoundary>
  );
}

async function AuditContent({ searchParams }: { searchParams: SearchParams }) {
  await requirePage("audit");
  const { type, page } = parseAuditParams(await searchParams);
  const [types, { rows, total, pageCount }] = await Promise.all([listAuditTypes(), listAuditLogs({ type, page })]);
  if (page > pageCount) redirect(auditHref({ type, page: pageCount }));
  return (
    <AdminPage title="Nhật ký" description="Thay đổi của nhân viên, mới nhất ở trên. Không ghi thông tin cá nhân của khách.">
      <AuditTypeFilter types={types} current={type} />
      <AuditList entries={rows} filtered={!!type} />
      <AuditPagination type={type} page={page} pageCount={pageCount} total={total} />
    </AdminPage>
  );
}

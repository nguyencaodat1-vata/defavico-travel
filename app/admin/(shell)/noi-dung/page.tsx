import type { Metadata } from "next";
import Link from "next/link";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/modules/audit/lib/format";
import { requirePage } from "@/modules/auth/lib/session";
import { SECTION_OVERVIEW } from "@/modules/site-content/lib/section-fields";
import { listSectionSummaries } from "@/modules/site-content/queries/admin";
import { SECTION_LABELS } from "@/modules/site-content/schemas/sections";

export const metadata: Metadata = { title: "Nội dung website" };

export default function SiteContentPage() {
  return (
    <AdminBoundary>
      <SiteContentList />
    </AdminBoundary>
  );
}

async function SiteContentList() {
  await requirePage("settings");
  const summaries = new Map((await listSectionSummaries()).map((s) => [s.key, s]));
  return (
    <AdminPage title="Nội dung website" description="Chữ và ảnh dùng chung trên website: đầu trang, trang chủ, liên hệ, trang pháp lý. Chọn một mục để sửa.">
      <div className="grid gap-8">
        {SECTION_OVERVIEW.map((group) => (
          <section key={group.title} aria-labelledby={`nhom-${group.title}`}>
            <h2 id={`nhom-${group.title}`} className="mb-3 text-sm font-semibold text-muted-foreground">{group.title}</h2>
            <ul className="divide-y rounded-lg border bg-card">
              {group.items.map(({ key, description }) => {
                const summary = summaries.get(key);
                return (
                  <li key={key} className="grid gap-1 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                    <div className="grid min-w-0 gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/noi-dung/${key}`} className="font-medium hover:underline">{SECTION_LABELS[key]}</Link>
                        {summary?.legal && (
                          <Badge variant={summary.legal.published ? "default" : "secondary"}>
                            {summary.legal.published ? "Đang hiển thị" : "Chưa hiển thị"}
                          </Badge>
                        )}
                        {summary?.legal && summary.legal.placeholders > 0 && (
                          <Badge variant="outline">Còn {summary.legal.placeholders} chỗ cần bổ sung</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{description}</p>
                    </div>
                    <p className="text-xs text-muted-foreground sm:text-right">
                      {summary?.updatedAt ? `Cập nhật ${formatDateTime(summary.updatedAt)}` : "Chưa có dữ liệu"}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </AdminPage>
  );
}

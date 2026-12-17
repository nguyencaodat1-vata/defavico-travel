import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminSectionForm } from "@/modules/site-content/components/admin-section-form";
import { getAdminSection } from "@/modules/site-content/queries/admin";
import { SECTION_LABELS, SECTION_SCHEMAS, type SectionKey } from "@/modules/site-content/schemas/sections";
import { AdminLinkButton } from "@/modules/site-content/components/admin-link-button";

export const metadata: Metadata = { title: "Sửa nội dung website" };

export default function EditSectionPage({ params }: PageProps<"/admin/noi-dung/[key]">) {
  return (
    <AdminBoundary>
      <EditSectionContent params={params} />
    </AdminBoundary>
  );
}

async function EditSectionContent({ params }: { params: PageProps<"/admin/noi-dung/[key]">["params"] }) {
  await requirePage("settings");
  const { key } = await params;
  if (!Object.hasOwn(SECTION_SCHEMAS, key)) notFound();
  const sectionKey = key as SectionKey;
  const section = await getAdminSection(sectionKey);
  return (
    <AdminPage
      title={SECTION_LABELS[sectionKey]}
      description="Thay đổi hiện trên website ngay sau khi lưu."
      actions={
        <AdminLinkButton variant="outline" href="/admin/noi-dung">
          Tất cả nội dung
        </AdminLinkButton>
      }
    >
      {section.status === "ok" ? (
        <AdminSectionForm
          key={sectionKey}
          sectionKey={sectionKey}
          initial={section.data as Record<string, unknown>}
          updatedAt={section.updatedAt.toISOString()}
        />
      ) : (
        <Alert variant="destructive">
          <AlertDescription>
            {section.status === "missing"
              ? "Khu vực này chưa có dữ liệu gốc nên chưa sửa được. Hãy báo bộ phận kỹ thuật nạp lại nội dung ban đầu."
              : "Dữ liệu đang lưu của khu vực này không đúng định dạng nên chưa sửa được. Hãy báo bộ phận kỹ thuật kiểm tra."}
          </AlertDescription>
        </Alert>
      )}
    </AdminPage>
  );
}

import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/modules/audit/lib/format";
import { requirePage } from "@/modules/auth/lib/session";
import { InquiryDetailView } from "@/modules/inquiries/components/inquiry-detail";
import { INQUIRY_KIND_LABELS } from "@/modules/inquiries/lib/status";
import { getInquiryDetail, listAssignableStaff } from "@/modules/inquiries/queries/admin";

export const metadata: Metadata = { title: "Chi tiết yêu cầu" };

type Params = Promise<{ id: string }>;

export default function InquiryDetailPage({ params }: { params: Params }) {
  return (
    <AdminBoundary>
      <DetailContent params={params} />
    </AdminBoundary>
  );
}

async function DetailContent({ params }: { params: Params }) {
  const viewer = await requirePage("inquiries");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [inquiry, staff] = await Promise.all([getInquiryDetail(id), listAssignableStaff()]);
  if (!inquiry) notFound();
  return (
    <AdminPage
      title={`Yêu cầu ${inquiry.reference}`}
      description={`${INQUIRY_KIND_LABELS[inquiry.kind]}: ${inquiry.subject} · nhận lúc ${formatDateTime(inquiry.createdAt)}`}
      actions={
        <Link href="/admin/yeu-cau" className={buttonVariants({ variant: "outline" })}>
          <ArrowLeftIcon data-icon="inline-start" />
          Hộp thư yêu cầu
        </Link>
      }
    >
      <InquiryDetailView inquiry={inquiry} staff={staff} viewer={viewer} />
    </AdminPage>
  );
}

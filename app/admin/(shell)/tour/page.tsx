import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminBoundary, AdminPage } from "@/components/admin/admin-page";
import { buttonVariants } from "@/components/ui/button";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminTourFilters } from "@/modules/tours/components/admin-tour-filters";
import { AdminTourList } from "@/modules/tours/components/admin-tour-list";
import { listAdminTours } from "@/modules/tours/queries/admin";
import { hasTourFilters, parseTourListParams } from "@/modules/tours/schemas/admin-list";

export const metadata: Metadata = { title: "Tour" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ToursPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AdminBoundary>
      <ToursContent searchParams={searchParams} />
    </AdminBoundary>
  );
}

async function ToursContent({ searchParams }: { searchParams: SearchParams }) {
  await requirePage("content");
  const filters = parseTourListParams(await searchParams);
  const { rows, total } = await listAdminTours(filters);
  return (
    <AdminPage
      title="Tour"
      description="Tour hiển thị trên website theo thứ tự dưới đây. Bản nháp chỉ nhân viên thấy."
      actions={
        <Link href="/admin/tour/moi" className={buttonVariants()}>
          <PlusIcon data-icon="inline-start" />
          Thêm tour
        </Link>
      }
    >
      <AdminTourFilters filters={filters} />
      <AdminTourList rows={rows} total={total} filtered={hasTourFilters(filters)} />
    </AdminPage>
  );
}

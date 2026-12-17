import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminBoundary } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminTourEditor } from "@/modules/tours/components/admin-tour-editor";
import { getTourEditorData } from "@/modules/tours/queries/admin";

export const metadata: Metadata = { title: "Sửa tour" };

type Params = Promise<{ id: string }>;

export default function EditTourPage({ params }: { params: Params }) {
  return (
    <AdminBoundary>
      <EditTourContent params={params} />
    </AdminBoundary>
  );
}

async function EditTourContent({ params }: { params: Params }) {
  await requirePage("content");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const tour = await getTourEditorData(id);
  if (!tour) notFound();
  return <AdminTourEditor key={tour.id} tour={tour} />;
}

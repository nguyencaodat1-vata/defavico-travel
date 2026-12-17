import type { Metadata } from "next";
import { AdminBoundary } from "@/components/admin/admin-page";
import { requirePage } from "@/modules/auth/lib/session";
import { AdminTourEditor } from "@/modules/tours/components/admin-tour-editor";

export const metadata: Metadata = { title: "Thêm tour" };

export default function NewTourPage() {
  return (
    <AdminBoundary>
      <NewTourContent />
    </AdminBoundary>
  );
}

async function NewTourContent() {
  await requirePage("content");
  return <AdminTourEditor tour={null} />;
}

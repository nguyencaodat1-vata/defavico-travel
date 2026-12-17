import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

/** Đường dẫn `/admin/...` gõ sai ra trang 404 của khu quản trị thay vì trang 404 của khách. */
export default function UnknownAdminPage() {
  notFound();
}

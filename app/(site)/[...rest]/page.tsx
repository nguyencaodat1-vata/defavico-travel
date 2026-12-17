import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Không tìm thấy trang", robots: { index: false, follow: false } };

/** Mọi đường dẫn công khai không khớp trang nào đều ra trang 404 có mã trạng thái 404. */
export default function UnknownPage() {
  notFound();
}

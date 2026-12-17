import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <main className="flex min-h-[60dvh] flex-1 items-center justify-center px-4 py-16">
      <div className="max-w-sm text-center">
        <p className="text-sm font-medium text-muted-foreground">404</p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">Không tìm thấy trang</h1>
        <p className="mt-2 text-sm text-muted-foreground">Trang này không tồn tại hoặc mục bạn tìm đã bị xóa.</p>
        <Link href="/admin" className={buttonVariants({ className: "mt-6" })}>
          Về trang Tổng quan
        </Link>
      </div>
    </main>
  );
}

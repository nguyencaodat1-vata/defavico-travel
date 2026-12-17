"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

/** Lỗi ngoài dự kiến trong khu quản trị. Không hiện chi tiết lỗi, chỉ mã để đối chiếu log. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[60dvh] flex-1 items-center justify-center px-4 py-16">
      <div role="alert" className="max-w-sm text-center">
        <h1 className="text-xl font-semibold tracking-tight">Đã có lỗi xảy ra</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Thao tác chưa hoàn tất. Hãy thử lại; nếu vẫn lỗi, báo bộ phận kỹ thuật kèm mã bên dưới.
        </p>
        {digest && <p className="mt-2 font-mono text-xs text-muted-foreground">Mã lỗi: {digest}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={() => retry()}>Thử lại</Button>
          <Link href="/admin" className={buttonVariants({ variant: "outline" })}>
            Về trang Tổng quan
          </Link>
        </div>
      </div>
    </main>
  );
}

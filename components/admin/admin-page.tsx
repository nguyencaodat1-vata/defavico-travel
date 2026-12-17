import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/** Khung mọi trang quản trị: tiêu đề, mô tả ngắn, nút hành động, nội dung. */
export function AdminPage({ title, description, actions, children }: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-balance">{title}</h1>
          {description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

/** Skeleton mặc định khi trang đang đọc dữ liệu. */
export function AdminPageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8" aria-busy="true">
      <span className="sr-only">Đang tải</span>
      <Skeleton className="mb-6 h-7 w-56" />
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

/** Bọc phần đọc phiên và dữ liệu của trang: `requirePage` phải được gọi bên trong. */
export function AdminBoundary({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<AdminPageSkeleton />}>{children}</Suspense>;
}

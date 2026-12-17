import { ChevronLeftIcon, ChevronRightIcon, HistoryIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/modules/audit/lib/format";
import { auditHref, auditTypeLabel } from "@/modules/audit/lib/labels";

type Entry = { id: string; actorName: string; action: string; entityType: string; summary: string; createdAt: Date };

/** Bộ lọc theo loại: các liên kết, không cần JavaScript. */
export function AuditTypeFilter({ types, current }: { types: string[]; current: string | null }) {
  const options = [{ value: null, label: "Tất cả" }, ...types.map((t) => ({ value: t, label: auditTypeLabel(t) }))];
  if (current && !types.includes(current)) options.push({ value: current, label: auditTypeLabel(current) });
  return (
    <nav aria-label="Lọc theo loại" className="mb-4">
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.value === current;
          return (
            <li key={option.value ?? "tat-ca"}>
              <Link
                href={auditHref({ type: option.value, page: 1 })}
                aria-current={active ? "page" : undefined}
                className={cn(buttonVariants({ variant: active ? "default" : "outline", size: "sm" }), "rounded-full")}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AuditList({ entries, filtered }: { entries: Entry[]; filtered: boolean }) {
  if (entries.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HistoryIcon />
          </EmptyMedia>
          <EmptyTitle>{filtered ? "Không có thay đổi nào thuộc loại này" : "Chưa có thay đổi nào"}</EmptyTitle>
          <EmptyDescription>Mỗi lần nhân viên thêm, sửa hay khóa một mục, nhật ký sẽ ghi lại ở đây.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <ol className="divide-y rounded-lg border bg-card">
      {entries.map((entry) => (
        <li key={entry.id} className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <time dateTime={entry.createdAt.toISOString()} className="text-sm text-muted-foreground tabular-nums">
            {formatDateTime(entry.createdAt)}
          </time>
          <div className="grid min-w-0 gap-1">
            <p className="break-words">{entry.summary}</p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>{entry.actorName}</span>
              <Badge variant="secondary">{auditTypeLabel(entry.entityType)}</Badge>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function AuditPagination({ type, page, pageCount, total }: { type: string | null; page: number; pageCount: number; total: number }) {
  if (pageCount <= 1) return null;
  const linkClass = buttonVariants({ variant: "outline", size: "sm" });
  return (
    <nav aria-label="Phân trang" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Trang {page}/{pageCount} · {total.toLocaleString("vi-VN")} mục
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={auditHref({ type, page: page - 1 })} className={linkClass} rel="prev">
            <ChevronLeftIcon data-icon="inline-start" />
            Trang trước
          </Link>
        ) : (
          <span className={cn(linkClass, "pointer-events-none opacity-50")} aria-disabled="true">
            <ChevronLeftIcon data-icon="inline-start" />
            Trang trước
          </span>
        )}
        {page < pageCount ? (
          <Link href={auditHref({ type, page: page + 1 })} className={linkClass} rel="next">
            Trang sau
            <ChevronRightIcon data-icon="inline-end" />
          </Link>
        ) : (
          <span className={cn(linkClass, "pointer-events-none opacity-50")} aria-disabled="true">
            Trang sau
            <ChevronRightIcon data-icon="inline-end" />
          </span>
        )}
      </div>
    </nav>
  );
}

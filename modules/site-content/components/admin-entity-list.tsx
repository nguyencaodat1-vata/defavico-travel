import Link from "next/link";
import { PublishBadge } from "@/components/admin/publish-badge";
import type { ActionResult } from "@/lib/action-result";
import type { PublishStatus } from "@/lib/db/schemas/catalog.schema";
import { formatDate } from "@/modules/audit/lib/format";
import { AdminRowActions } from "./admin-row-actions";

export type AdminEntityRow = {
  id: string;
  title: string;
  /** Các dòng chữ phụ, đã bỏ dòng rỗng. */
  details: string[];
  image?: string;
  status: PublishStatus;
  updatedAt: Date;
  /** Vị trí trong danh sách đầy đủ, để bật tắt nút đổi vị trí. */
  index: number;
};

/** Danh sách quản trị dùng chung cho dịch vụ, cẩm nang và đối tác. */
export function AdminEntityList({ rows, total, noun, basePath, setStatus, remove, move, emptyHint }: {
  rows: AdminEntityRow[];
  total: number;
  noun: string;
  basePath: string;
  setStatus: React.ComponentProps<typeof AdminRowActions>["setStatus"];
  remove: (input: { id: string }) => Promise<ActionResult>;
  move?: (input: { id: string; direction: "up" | "down" }) => Promise<ActionResult>;
  emptyHint: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
        {total === 0 ? emptyHint : `Không có ${noun} nào khớp bộ lọc.`}
      </div>
    );
  }
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {rows.map((row) => (
        <li key={row.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex min-w-0 items-center gap-3">
            {row.image !== undefined && (
              row.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.image} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-md border bg-muted object-cover" />
              ) : (
                <span aria-hidden className="h-12 w-16 shrink-0 rounded-md border bg-muted" />
              )
            )}
            <div className="grid min-w-0 gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`${basePath}/${row.id}`} className="font-medium hover:underline">{row.title}</Link>
                <PublishBadge status={row.status} />
              </div>
              {row.details.length > 0 && <p className="truncate text-sm text-muted-foreground">{row.details.join(" · ")}</p>}
              <p className="text-xs text-muted-foreground">Cập nhật {formatDate(row.updatedAt)}</p>
            </div>
          </div>
          <AdminRowActions
            id={row.id}
            name={row.title}
            noun={noun}
            status={row.status}
            updatedAt={row.updatedAt.toISOString()}
            editHref={`${basePath}/${row.id}`}
            setStatus={setStatus}
            remove={remove}
            move={move}
            position={move ? { index: row.index, total } : undefined}
          />
        </li>
      ))}
    </ul>
  );
}

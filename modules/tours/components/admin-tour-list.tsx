import { ImageIcon, MapIcon, StarIcon, TriangleAlertIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PublishBadge } from "@/components/admin/publish-badge";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { formatDate } from "@/modules/audit/lib/format";
import { TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { formatDuration, formatTourPrice } from "@/modules/tours/lib/format";
import type { AdminTourRow } from "@/modules/tours/queries/admin";
import { tourWarnings } from "@/modules/tours/schemas/admin-list";
import { AdminTourRowActions } from "./admin-tour-row-actions";

/** Danh sách tour theo thứ tự hiển thị trên website, xếp dọc trên điện thoại. */
export function AdminTourList({ rows, total, filtered }: { rows: AdminTourRow[]; total: number; filtered: boolean }) {
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MapIcon />
          </EmptyMedia>
          <EmptyTitle>{filtered ? "Không có tour nào khớp bộ lọc" : "Chưa có tour nào"}</EmptyTitle>
          <EmptyDescription>
            {filtered ? (
              <>
                Thử từ khóa khác hoặc <Link href="/admin/tour">xem tất cả tour</Link>.
              </>
            ) : (
              "Bấm “Thêm tour” để tạo tour đầu tiên."
            )}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <p className="mb-2 text-sm text-muted-foreground">
        {filtered
          ? `${rows.length.toLocaleString("vi-VN")}/${total.toLocaleString("vi-VN")} tour. Bỏ lọc để sắp xếp thứ tự.`
          : `${total.toLocaleString("vi-VN")} tour, theo thứ tự hiển thị trên website.`}
      </p>
      <ol className="divide-y rounded-lg border bg-card">
        {rows.map((tour) => {
          const warnings = tourWarnings(tour);
          return (
            <li key={tour.id} className="grid gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="flex min-w-0 gap-3 sm:gap-4">
                <div className="relative aspect-[4/3] w-16 shrink-0 self-start overflow-hidden rounded-md border bg-muted sm:w-24">
                  {tour.coverImage ? (
                    <Image src={tour.coverImage} alt="" fill unoptimized sizes="96px" className="object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-muted-foreground">
                      <ImageIcon aria-hidden className="size-5" />
                      <span className="sr-only">Chưa có ảnh bìa</span>
                    </span>
                  )}
                </div>
                <div className="grid min-w-0 gap-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-xs text-muted-foreground tabular-nums" title="Thứ tự hiển thị">
                      {tour.position}.
                    </span>
                    <Link href={`/admin/tour/${tour.id}`} className="font-medium break-words underline-offset-4 hover:underline">
                      {tour.name}
                    </Link>
                    {tour.code && <Badge variant="outline">{tour.code}</Badge>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <PublishBadge status={tour.status} />
                    {tour.featured && (
                      <Badge variant="secondary">
                        <StarIcon data-icon="inline-start" aria-hidden />
                        Nổi bật
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">{TOUR_CATEGORY_LABELS[tour.category]}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatDuration(tour.durationDays, tour.nights)} · {formatTourPrice(tour)} · Cập nhật {formatDate(tour.updatedAt)}
                  </p>
                  {warnings.length > 0 && (
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-amber-700 dark:text-amber-400">
                      <TriangleAlertIcon aria-hidden className="size-3.5" />
                      <span className="sr-only">Cần kiểm tra: </span>
                      {warnings.map((warning) => (
                        <span key={warning}>{warning}</span>
                      ))}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex justify-end">
                <AdminTourRowActions
                  tour={{ id: tour.id, name: tour.name, slug: tour.slug, status: tour.status }}
                  canMoveUp={!filtered && !tour.isFirst}
                  canMoveDown={!filtered && !tour.isLast}
                  reorderHint={filtered ? "Bỏ lọc để sắp xếp thứ tự" : undefined}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

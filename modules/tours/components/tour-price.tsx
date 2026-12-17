import { ArrowRightIcon, FileTextIcon } from "lucide-react";
import { ButtonLink } from "@/components/site/button-link";
import { formatDuration, formatTourPrice } from "@/modules/tours/lib/format";
import type { TourDetail } from "@/modules/tours/queries/public";

/** Khối giá và lời mời tư vấn: dính bên phải trên máy tính. */
export function TourPriceCard({ tour }: { tour: TourDetail }) {
  const onRequest = tour.priceMode !== "from";
  return (
    <aside aria-label="Giá và đặt tư vấn" className="rounded-sm border bg-card p-6 lg:sticky lg:top-28">
      <p className="text-[0.8125rem] font-semibold text-muted-foreground">{onRequest ? "Giá tour" : "Giá tham khảo"}</p>
      <p className="mt-1 font-display text-3xl leading-tight text-[color:var(--ink)]">{formatTourPrice(tour)}</p>
      <p className="mt-1 text-[0.9375rem] text-muted-foreground">{formatDuration(tour.durationDays, tour.nights)}</p>
      <ButtonLink href={`/tu-van?tour=${encodeURIComponent(tour.slug)}`} className="mt-6 w-full">
        Nhận tư vấn tour này
        <ArrowRightIcon aria-hidden />
      </ButtonLink>
      {tour.catalogueUrl && (
        <a href={tour.catalogueUrl} target="_blank" rel="noopener" className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-sm border border-input text-[0.9375rem] font-semibold hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <FileTextIcon aria-hidden className="size-4" />
          Xem catalogue (PDF)
        </a>
      )}
    </aside>
  );
}

/** Thanh gọn dưới màn hình điện thoại. Đặt ở cuối vùng nội dung: `sticky` nên dừng lại trước chân trang. */
export function TourMobileBar({ tour }: { tour: TourDetail }) {
  return (
    <div className="sticky bottom-0 z-30 border-t bg-card px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
        <p className="min-w-0 text-[0.9375rem] leading-tight font-semibold text-card-foreground">{formatTourPrice(tour)}</p>
        <ButtonLink href={`/tu-van?tour=${encodeURIComponent(tour.slug)}`} className="shrink-0">
          Nhận tư vấn
        </ButtonLink>
      </div>
    </div>
  );
}

import { ClockIcon, MapPinIcon } from "lucide-react";
import Link from "next/link";
import { SiteImage } from "@/components/site/site-image";
import { TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { formatDuration, formatTourPrice } from "@/modules/tours/lib/format";
import type { TourCardData } from "@/modules/tours/queries/public";

/** Thẻ tour trong lưới. `priority` cho các thẻ nằm ngay màn hình đầu. */
export function TourCard({ tour, priority = false }: { tour: TourCardData; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-secondary">
        <SiteImage
          src={tour.coverImage}
          alt={tour.coverAlt}
          fill
          preload={priority}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
        />
        <span className="absolute top-3 left-3 rounded-sm bg-card/95 px-2.5 py-1 text-xs font-semibold text-card-foreground">
          {TOUR_CATEGORY_LABELS[tour.category]}
        </span>
      </div>
      <p className="mt-4 flex items-start gap-1.5 text-[0.8125rem] text-muted-foreground">
        <MapPinIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        {tour.destinations.join(" · ")}
      </p>
      <h3 className="mt-1.5 text-2xl">
        <Link href={`/tours/${tour.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring">
          {tour.name}
        </Link>
      </h3>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[0.8125rem] [h3+&]:mt-4">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <ClockIcon aria-hidden className="size-3.5" />
          {formatDuration(tour.durationDays, tour.nights)}
        </span>
        <span className="font-semibold text-card-foreground">{formatTourPrice(tour)}</span>
      </div>
    </article>
  );
}

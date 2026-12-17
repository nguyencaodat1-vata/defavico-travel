import { TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { formatDuration } from "@/modules/tours/lib/format";
import type { TourDetail } from "@/modules/tours/queries/public";

/** Thông tin nhanh: thời lượng, điểm đến, mã tour, dòng sản phẩm, và lộ trình dạng các điểm dừng. */
export function TourFacts({ tour, stops }: { tour: TourDetail; stops: string[] }) {
  const facts = [
    { label: "Thời lượng", value: formatDuration(tour.durationDays, tour.nights) },
    tour.destinations.length ? { label: "Điểm đến", value: tour.destinations.join(", ") } : null,
    tour.code ? { label: "Mã tour", value: tour.code } : null,
    { label: "Dòng sản phẩm", value: TOUR_CATEGORY_LABELS[tour.category] },
  ].filter((fact) => fact !== null);

  return (
    <div className="border-y">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 py-6 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
        {facts.map((fact) => (
          <div key={fact.label} className={fact.label === "Điểm đến" ? "col-span-2 sm:col-span-1" : undefined}>
            <dt className="text-[0.8125rem] font-semibold text-muted-foreground">{fact.label}</dt>
            <dd className="mt-1 text-base font-medium text-foreground">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {stops.length > 1 && (
        <div className="border-t py-6">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground" id="lo-trinh">
            Lộ trình
          </p>
          <ol aria-labelledby="lo-trinh" className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-medium">
            {stops.map((stop, index) => (
              <li key={`${stop}-${index}`} className="flex items-center gap-2">
                {index > 0 && (
                  <span aria-hidden className="text-gold-strong">
                    →
                  </span>
                )}
                {stop}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

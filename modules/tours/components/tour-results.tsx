"use client";

import { debounce, parseAsString, useQueryStates } from "nuqs";
import { useMemo, useRef } from "react";
import { ButtonLink, siteButton } from "@/components/site/button-link";
import { filterTours, hasActiveFilters, resolveFilters, type ExplorerTour, type FilterOptions } from "@/modules/tours/lib/filters";
import { TourFilterBar } from "./tour-filters";
import { TourGrid } from "./tour-grid";

const PARAMS = {
  q: parseAsString.withDefault(""),
  dong: parseAsString.withDefault(""),
  diemDen: parseAsString.withDefault(""),
  ngay: parseAsString.withDefault(""),
  sapXep: parseAsString.withDefault(""),
};
const URL_KEYS = { diemDen: "diem-den", sapXep: "sap-xep" } as const;

type Props = {
  tours: ExplorerTour[];
  /** Thẻ tour dựng sẵn trên server, theo slug, để HTML đầu tiên có đủ danh sách. */
  cards: Record<string, React.ReactNode>;
  options: FilterOptions;
};

/** Danh sách tour lọc tức thì: trạng thái nằm trong URL (`?q=`, `?dong=`, `?diem-den=`, `?ngay=`, `?sap-xep=`). */
export function TourResults({ tours, cards, options }: Props) {
  const [raw, setRaw] = useQueryStates(PARAMS, { urlKeys: URL_KEYS, history: "replace" });
  const searchRef = useRef<HTMLInputElement>(null);
  const filters = useMemo(() => resolveFilters(raw, options.destinationLabels), [raw, options.destinationLabels]);
  const visible = useMemo(() => filterTours(tours, filters), [tours, filters]);
  const active = hasActiveFilters(filters);

  function reset() {
    void setRaw({ q: "", dong: "", diemDen: "", ngay: "" });
    searchRef.current?.focus();
  }

  return (
    <>
      <section className="border-y bg-secondary/50" aria-label="Bộ lọc">
        <div className="mx-auto w-full max-w-[1320px] px-[clamp(1.25rem,5.45vw,6.25rem)] py-8 2xl:px-0">
          <TourFilterBar
            options={options}
            filters={filters}
            query={raw.q}
            total={tours.length}
            searchRef={searchRef}
            onQuery={(value) => void setRaw({ q: value }, { limitUrlUpdates: value ? debounce(250) : undefined })}
            onChange={(patch) => void setRaw(patch)}
          />
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1320px] px-[clamp(1.25rem,5.45vw,6.25rem)] py-10 md:py-14 2xl:px-0" aria-label="Danh sách tour">
        <div className="mb-8 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p role="status" className="text-[0.9375rem] text-muted-foreground">
            {!active ? `${tours.length} hành trình` : visible.length === 0 ? "Không có hành trình phù hợp" : `${visible.length} trên ${tours.length} hành trình phù hợp`}
          </p>
          {active && (
            <button type="button" onClick={reset} className="min-h-11 text-[0.9375rem] font-semibold text-gold-strong underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Xóa bộ lọc
            </button>
          )}
        </div>

        {visible.length > 0 ? (
          <TourGrid items={visible.map((tour) => ({ slug: tour.slug, node: cards[tour.slug] }))} />
        ) : (
          <div className="mx-auto max-w-lg py-12 text-center">
            <h2 className="text-3xl">Chưa có hành trình phù hợp</h2>
            <p className="mt-4 text-muted-foreground">Thử bớt bộ lọc, hoặc cho Defavico biết bạn muốn đi đâu để được gợi ý.</p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
              <button type="button" onClick={reset} className={siteButton("outline")}>
                Xóa bộ lọc
              </button>
              <ButtonLink href="/tu-van">Nhờ Defavico gợi ý</ButtonLink>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

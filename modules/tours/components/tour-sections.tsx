import { RichText } from "@/components/site/rich-text";
import { SplitTitle } from "@/components/site/heading";

/** Tiêu đề khối trong trang tour. */
export function TourSection({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-tieu-de` : undefined} className="scroll-mt-28 pt-14 md:pt-20">
      <h2 id={id ? `${id}-tieu-de` : undefined} className="mb-6 text-3xl md:text-4xl">
        <SplitTitle title={title} />
      </h2>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2.5 pl-5 text-base leading-relaxed marker:text-gold">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

export function TourHotels({ hotels }: { hotels: string[] }) {
  if (!hotels.length) return null;
  return (
    <TourSection id="khach-san" title={"Nơi\nlưu trú"}>
      <BulletList items={hotels} />
    </TourSection>
  );
}

/** Giá đã gồm và chưa gồm, đặt cạnh nhau khi cả hai có nội dung. */
export function TourInclusions({ inclusions, exclusions }: { inclusions: string[]; exclusions: string[] }) {
  if (!inclusions.length && !exclusions.length) return null;
  return (
    <TourSection id="bao-gom" title={"Giá tour\nbao gồm"}>
      <div className="grid gap-10 md:grid-cols-2">
        {inclusions.length > 0 && (
          <div>
            <h3 className="mb-4 text-2xl">Đã bao gồm</h3>
            <BulletList items={inclusions} />
          </div>
        )}
        {exclusions.length > 0 && (
          <div>
            <h3 className="mb-4 text-2xl">Chưa bao gồm</h3>
            <BulletList items={exclusions} />
          </div>
        )}
      </div>
    </TourSection>
  );
}

export function TourTerms({ terms }: { terms: string }) {
  if (!terms.trim()) return null;
  return (
    <TourSection id="dieu-khoan" title={"Điều kiện\nđi kèm"}>
      <RichText source={terms} />
    </TourSection>
  );
}

export type DepartureRow = { id: string; date: string; statusLabel: string; full: boolean; note: string };

export function TourDepartures({ departures }: { departures: DepartureRow[] }) {
  if (!departures.length) return null;
  return (
    <TourSection id="khoi-hanh" title={"Ngày\nkhởi hành"}>
      <ul className="divide-y border-y">
        {departures.map((departure) => (
          <li key={departure.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 text-base">
            <span className="font-semibold">{departure.date}</span>
            {departure.note && <span className="flex-1 text-muted-foreground">{departure.note}</span>}
            <span className={departure.full ? "text-muted-foreground" : "font-semibold text-gold-strong"}>{departure.statusLabel}</span>
          </li>
        ))}
      </ul>
    </TourSection>
  );
}

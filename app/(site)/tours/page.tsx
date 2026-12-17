import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Container } from "@/components/site/container";
import { Kicker, SplitTitle } from "@/components/site/heading";
import { JsonLd } from "@/components/site/json-ld";
import { pageMetadata, plainTitle } from "@/lib/site/page-metadata";
import { absoluteUrl } from "@/lib/site/url";
import { Invitation } from "@/modules/site-content/components/invitation";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { TourCard } from "@/modules/tours/components/tour-card";
import { TourGrid } from "@/modules/tours/components/tour-grid";
import { TourResults } from "@/modules/tours/components/tour-results";
import { TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { buildFilterOptions, type ExplorerTour } from "@/modules/tours/lib/filters";
import { buildSearchText } from "@/modules/tours/lib/search";
import { getPublishedTours, getTourSearchDetails } from "@/modules/tours/queries/public";

export async function generateMetadata(): Promise<Metadata> {
  const { tours: intro, seo } = await getSiteContent();
  return pageMetadata({ path: "/tours", title: plainTitle(intro.title), description: intro.description || seo.description, image: seo.image });
}

export default async function ToursPage() {
  const [{ tours: intro }, tours, searchDetails] = await Promise.all([getSiteContent(), getPublishedTours(), getTourSearchDetails()]);

  const explorer: ExplorerTour[] = tours.map((tour) => ({
    slug: tour.slug,
    name: tour.name,
    category: tour.category,
    durationDays: tour.durationDays,
    destinations: tour.destinations,
    searchText: buildSearchText({ ...tour, category: TOUR_CATEGORY_LABELS[tour.category], ...searchDetails[tour.id] }),
    priceFrom: tour.priceMode === "from" ? tour.priceFrom : null,
  }));
  const cards = Object.fromEntries(tours.map((tour, index) => [tour.slug, <TourCard key={tour.slug} tour={tour} priority={index < 3} />]));
  const all = tours.map((tour) => ({ slug: tour.slug, node: cards[tour.slug] }));

  return (
    <>
      <Container className="pt-8 pb-10 md:pt-12 md:pb-14">
        <Breadcrumbs items={[{ label: "Tour châu Âu", href: "/tours" }]} />
        <div className="mt-8 max-w-3xl space-y-5 md:mt-12">
          <Kicker>{intro.eyebrow}</Kicker>
          <h1 className="text-[clamp(2.5rem,6vw,4.75rem)]">
            <SplitTitle title={intro.title} stacked />
          </h1>
          {intro.description && <p className="max-w-[56ch] text-lg text-muted-foreground">{intro.description}</p>}
        </div>
      </Container>

      {/* Chưa có JavaScript hoặc đang tải: HTML đã có đủ danh sách; khi trang chạy, bộ lọc thay thế phần này. */}
      <Suspense
        fallback={
          <>
            <div aria-hidden className="h-[27rem] border-y bg-secondary/50 sm:h-[18rem]" />
            <section className="mx-auto w-full max-w-[1320px] px-[clamp(1.25rem,5.45vw,6.25rem)] py-10 md:py-14 2xl:px-0" aria-label="Danh sách tour">
              <p className="mb-8 flex min-h-11 items-center text-[0.9375rem] text-muted-foreground">{tours.length} hành trình</p>
              <TourGrid items={all} />
            </section>
          </>
        }
      >
        <TourResults tours={explorer} cards={cards} options={buildFilterOptions(explorer)} />
      </Suspense>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: tours.map((tour, index) => ({ "@type": "ListItem", position: index + 1, name: tour.name, url: absoluteUrl(`/tours/${tour.slug}`) })),
        }}
      />
      <Invitation />
    </>
  );
}

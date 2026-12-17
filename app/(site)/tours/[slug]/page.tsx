import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Container } from "@/components/site/container";
import { Kicker } from "@/components/site/heading";
import { JsonLd } from "@/components/site/json-ld";
import { SiteImage } from "@/components/site/site-image";
import { pageMetadata } from "@/lib/site/page-metadata";
import { cn } from "@/lib/utils";
import { Invitation } from "@/modules/site-content/components/invitation";
import { TourFacts } from "@/modules/tours/components/tour-facts";
import { TourGallery } from "@/modules/tours/components/tour-gallery";
import { TourItinerary } from "@/modules/tours/components/tour-itinerary";
import { TourMobileBar, TourPriceCard } from "@/modules/tours/components/tour-price";
import { TourRelated } from "@/modules/tours/components/tour-related";
import { TourDepartures, TourHotels, TourInclusions, TourSection, TourTerms } from "@/modules/tours/components/tour-sections";
import { TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { getPublishedTour, getPublishedTours } from "@/modules/tours/queries/public";
import {
  DEPARTURE_STATUS_LABELS,
  buildTourJsonLd,
  formatDepartureDate,
  isAllCaps,
  itineraryMismatchNote,
  splitActivities,
  splitImages,
  splitRoute,
  titleCaseIfShouting,
  tourPageDescription,
  tourPageTitle,
} from "./_lib/detail";
import { upcomingDepartures } from "./_lib/upcoming";

/**
 * Chờ dựng xong trang rồi mới trả lời, để địa chỉ không tồn tại nhận đúng mã 404 ở production (mặc định
 * Next gửi khung trang với mã 200 trước). Mục đăng sau khi build vẫn được dựng ở lần mở đầu tiên.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const tours = await getPublishedTours();
  // Cache Components cần ít nhất một giá trị mẫu; slug này không tồn tại nên trả 404.
  return tours.length ? tours.map((tour) => ({ slug: tour.slug })) : [{ slug: "khong-co-tour" }];
}

export async function generateMetadata({ params }: PageProps<"/tours/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getPublishedTour(slug);
  if (!tour) return { title: "Không tìm thấy tour", robots: { index: false, follow: false } };
  return pageMetadata({
    path: `/tours/${tour.slug}`,
    title: tourPageTitle(tour),
    description: tourPageDescription(tour),
    image: tour.coverImage,
  });
}

export default async function TourPage({ params }: PageProps<"/tours/[slug]">) {
  // Đọc params ngoài Suspense để tour không tồn tại hoặc còn là bản nháp trả đúng mã 404.
  const { slug } = await params;
  const tour = await getPublishedTour(slug);
  if (!tour) notFound();

  const { photos, map } = splitImages(tour);
  const stops = splitRoute(tour.route);
  const days = tour.days.map((day) => ({ dayNo: day.dayNo, title: titleCaseIfShouting(day.title), activities: splitActivities(day.activities), media: day.image ? <SiteImage src={day.image} alt="" width={640} height={420} sizes="(min-width: 640px) 384px, 100vw" className="h-auto w-full rounded-sm" /> : undefined }));
  const mismatch = itineraryMismatchNote(days.length, tour.durationDays);
  const sameAsSubtitle = tour.summary.trim().toLowerCase() === tour.subtitle.trim().toLowerCase();
  const intro = (tour.introduction || (sameAsSubtitle ? "" : tour.summary)).split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const departures = (await upcomingDepartures(tour.departures)).map((departure) => ({
    id: departure.id,
    date: formatDepartureDate(departure.departsOn),
    statusLabel: DEPARTURE_STATUS_LABELS[departure.status],
    full: departure.status === "full",
    note: departure.note,
  }));

  return (
    <div>
      <Container className="pt-8 pb-10 md:pt-12 md:pb-12">
        <Breadcrumbs items={[{ label: "Tour châu Âu", href: "/tours" }, { label: tour.name, href: `/tours/${tour.slug}` }]} />
        <header className="mt-8 max-w-4xl space-y-5 md:mt-12">
          <Kicker>{TOUR_CATEGORY_LABELS[tour.category]}</Kicker>
          <h1 className="text-[clamp(2.25rem,5.5vw,4.25rem)]">{tour.name}</h1>
          {tour.subtitle && (
            <p className={cn("max-w-[60ch] text-muted-foreground", isAllCaps(tour.subtitle) ? "text-[0.9375rem] font-semibold tracking-[0.08em]" : "font-display text-xl italic md:text-2xl")}>{tour.subtitle}</p>
          )}
        </header>
      </Container>

      <Container className="grid gap-x-16 pb-16 lg:grid-cols-[minmax(0,1fr)_21.5rem] md:pb-24">
        <div className="min-w-0">
          {photos.length > 0 && <TourGallery photos={photos} name={tour.name} />}
          <div className={photos.length > 0 ? "mt-10" : undefined}>
            <TourFacts tour={tour} stops={stops} />
          </div>

          {intro.length > 0 && (
            <div className="mt-10 max-w-[68ch] space-y-5 text-lg leading-relaxed">
              {intro.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          )}

          <div className="mt-10 lg:hidden">
            <a href="#lich-trinh" className="inline-flex min-h-12 items-center gap-2 text-[0.9375rem] font-semibold text-gold-strong underline underline-offset-4">
              Xem lịch trình từng ngày
              <ArrowRightIcon aria-hidden className="size-4" />
            </a>
          </div>

          {map && (
            <TourSection id="ban-do" title={"Bản đồ\nhành trình"}>
              <figure>
                <SiteImage src={map.url} alt={map.caption || `Bản đồ hành trình ${tour.name}`} width={1540} height={800} sizes="(min-width: 1024px) 760px, 100vw" className="h-auto w-full max-w-[760px] rounded-sm border bg-card" />
                {map.caption && <figcaption className="mt-3 text-[0.9375rem] text-muted-foreground">{map.caption}</figcaption>}
              </figure>
            </TourSection>
          )}

          <TourSection id="lich-trinh" title={"Lịch trình\ntừng ngày"}>
            {mismatch && <p className="mb-6 max-w-[60ch] border-l-2 border-gold pl-4 text-base">{mismatch}</p>}
            {days.length > 0 && <TourItinerary days={days} />}
            {tour.closing && <p className="mt-10 max-w-[48ch] font-display text-2xl leading-snug text-[color:var(--ink)] italic">{tour.closing}</p>}
          </TourSection>

          <TourHotels hotels={tour.hotels} />
          <TourInclusions inclusions={tour.inclusions} exclusions={tour.exclusions} />
          <TourDepartures departures={departures} />
          <TourTerms terms={tour.terms} />
        </div>

        <div className="mt-14 lg:mt-0">
          <TourPriceCard tour={tour} />
        </div>
      </Container>

      <Suspense>
        <TourRelated tour={tour} />
      </Suspense>
      <Invitation href={`/tu-van?tour=${encodeURIComponent(tour.slug)}`} />
      <TourMobileBar tour={tour} />

      <JsonLd data={buildTourJsonLd(tour, tourPageDescription(tour))} />
    </div>
  );
}

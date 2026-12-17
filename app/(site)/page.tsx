import { ArrowRightIcon, SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink, SmartLink, siteButton } from "@/components/site/button-link";
import { Container } from "@/components/site/container";
import { HeroSlider } from "@/components/site/hero-slider";
import { Kicker, SplitTitle } from "@/components/site/heading";
import { JsonLd } from "@/components/site/json-ld";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site/url";
import { PostCard } from "@/modules/posts/components/post-card";
import { getPublishedPosts } from "@/modules/posts/queries/public";
import { Invitation } from "@/modules/site-content/components/invitation";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { TourCard } from "@/modules/tours/components/tour-card";
import { TOUR_CATEGORIES } from "@/modules/tours/lib/categories";
import { getPublishedTours } from "@/modules/tours/queries/public";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Một phong cách trỏ tới `/tours?dong=<khóa>` thì chỉ hiện khi dòng đó còn tour hiển thị. */
function styleHasTours(url: string, categories: Set<string>): boolean {
  const match = /^\/tours\?(?:.*&)?dong=([a-z]+)(?:&|$)/.exec(url);
  if (!match?.[1]) return true;
  const key = match[1];
  return !(TOUR_CATEGORIES as string[]).includes(key) || categories.has(key);
}

export default async function HomePage() {
  const [{ home, contact }, tours, posts] = await Promise.all([getSiteContent(), getPublishedTours(), getPublishedPosts()]);

  const featured = tours.filter((t) => t.featured).slice(0, 3);
  const featuredTours = featured.length ? featured : tours.slice(0, 3);
  const categories = new Set<string>(tours.map((t) => t.category));
  const styles = home.styles.filter((s) => styleHasTours(s.url, categories));
  const latestPosts = posts.slice(0, 3);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TravelAgency",
          name: SITE_NAME,
          url: SITE_URL,
          logo: absoluteUrl("/assets/logo.png"),
          telephone: contact.tel,
          email: contact.email,
          address: { "@type": "PostalAddress", streetAddress: contact.address },
          foundingDate: "2018",
        }}
      />

      <section aria-labelledby="hero-title">
        <Container className="grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-16 lg:py-20 xl:gap-24">
          <div className="space-y-7">
            <Kicker>{home.eyebrow}</Kicker>
            <h1 id="hero-title" className="text-[clamp(2.5rem,7vw,4.75rem)] [&_em]:text-gold-strong">
              <SplitTitle title={home.title} stacked />
            </h1>
            {home.description && <p className="max-w-xl text-lg leading-relaxed">{home.description}</p>}
            <form action="/tours" method="get" role="search" className="flex max-w-xl flex-col gap-3 sm:flex-row">
              <label htmlFor="hero-search" className="sr-only">
                Tìm tour
              </label>
              <input
                id="hero-search"
                name="q"
                type="search"
                maxLength={80}
                autoComplete="off"
                placeholder="Điểm đến hoặc tên tour"
                className="min-h-12 w-full min-w-0 rounded-sm border border-input bg-card px-4 text-base text-card-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              <button type="submit" className={siteButton("primary", "shrink-0")}>
                <SearchIcon aria-hidden />
                Tìm tour
              </button>
            </form>
          </div>
          <HeroSlider slides={home.slides} />
        </Container>
      </section>

      {home.featuredVisible && featuredTours.length > 0 && (
        <section aria-labelledby="featured-title" className="border-t">
          <Container className="py-16 md:py-24">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2 id="featured-title" className="text-4xl md:text-5xl [&_em]:text-gold-strong">
                <SplitTitle title={home.featuredTitle} />
              </h2>
              <SmartLink href="/tours" className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold text-card-foreground underline-offset-4 hover:underline">
                Xem tất cả tour
                <ArrowRightIcon aria-hidden className="size-4" />
              </SmartLink>
            </div>
            <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {featuredTours.map((tour) => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {home.stylesVisible && styles.length > 0 && (
        <section aria-labelledby="styles-title" className="bg-deep text-deep-foreground">
          <Container className="grid gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-20">
            <h2 id="styles-title" className="text-4xl text-deep-foreground md:text-5xl [&_em]:text-gold-soft">
              <SplitTitle title={home.stylesTitle} stacked />
            </h2>
            <ul className="border-b border-deep-foreground/20">
              {styles.map((style) => (
                <li key={style.url + style.label} className="border-t border-deep-foreground/20">
                  <SmartLink
                    href={style.url}
                    className="group flex min-h-20 items-center justify-between gap-6 py-5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-soft"
                  >
                    <span className="min-w-0">
                      <span className="block font-display text-2xl md:text-3xl">{style.label}</span>
                      {style.description && <span className="mt-1 block text-[0.9375rem] text-deep-foreground/80">{style.description}</span>}
                    </span>
                    <ArrowRightIcon aria-hidden className="size-5 shrink-0 text-gold-soft transition-transform duration-200 motion-safe:group-hover:translate-x-1" />
                  </SmartLink>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {home.journalVisible && latestPosts.length > 0 && (
        <section aria-labelledby="journal-title">
          <Container className="py-16 md:py-24">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <h2 id="journal-title" className="text-4xl md:text-5xl [&_em]:text-gold-strong">
                <SplitTitle title={home.journalTitle} />
              </h2>
              <ButtonLink href="/cam-nang" variant="outline">
                Xem cẩm nang
                <ArrowRightIcon aria-hidden />
              </ButtonLink>
            </div>
            <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {latestPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </Container>
        </section>
      )}

      <Invitation />
    </>
  );
}

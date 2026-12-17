import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedServices } from "@/modules/services/queries/public";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { TOUR_CATEGORIES, TOUR_CATEGORY_LABELS } from "@/modules/tours/lib/categories";
import { getPublishedTours } from "@/modules/tours/queries/public";
import { ButtonLink } from "./button-link";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";
import { SiteNav, SiteNavFallback, type NavItem } from "./site-nav";

/** Menu đầu trang: mục "tours" liệt kê dòng tour đang có tour hiển thị, mục "services" liệt kê dịch vụ đang hiển thị. */
async function getNavItems(): Promise<NavItem[]> {
  const [{ header }, tours, services] = await Promise.all([getSiteContent(), getPublishedTours(), getPublishedServices()]);
  const present = new Set(tours.map((t) => t.category));
  return header.menu.map((entry) => {
    let children: NavItem["children"] = [];
    if (entry.submenu === "tours") {
      children = TOUR_CATEGORIES.filter((c) => present.has(c)).map((c) => ({ label: TOUR_CATEGORY_LABELS[c], href: `/tours?dong=${c}` }));
    } else if (entry.submenu === "services") {
      children = services.map((s) => ({ label: s.title, href: `/dich-vu/${s.slug}` }));
    }
    return { label: entry.label, href: entry.url, children };
  });
}

/** Đầu trang cố định, thấp và gọn. */
export async function SiteHeader() {
  const [items, { header, contact }] = await Promise.all([getNavItems(), getSiteContent()]);
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <Container className="flex h-16 items-center justify-between gap-6 lg:h-[4.5rem]">
        <Link href="/" aria-label="Defavico Travel, trang chủ" className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <Image src="/assets/logo.png" alt="Defavico Travel" width={820} height={164} priority className="h-9 w-auto mix-blend-multiply lg:h-10" />
        </Link>
        <div className="hidden items-center gap-4 lg:flex">
          <Suspense fallback={<SiteNavFallback items={items} />}>
            <SiteNav items={items} />
          </Suspense>
          <ButtonLink href={header.ctaUrl} className="min-h-11 px-5">
            {header.ctaLabel}
            <ArrowRightIcon aria-hidden />
          </ButtonLink>
        </div>
        <Suspense fallback={<span className="size-11 lg:hidden" />}>
          <MobileNav items={items} cta={{ label: header.ctaLabel, href: header.ctaUrl }} phone={contact.phone} tel={contact.tel} />
        </Suspense>
      </Container>
    </header>
  );
}

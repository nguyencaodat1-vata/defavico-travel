import type { Metadata } from "next";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { displayFont, siteSans } from "@/lib/fonts";
import { SITE_NAME, SITE_URL } from "@/lib/site/url";
import { cn } from "@/lib/utils";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import "../globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getSiteContent();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: seo.title, template: `%s | ${SITE_NAME}` },
    description: seo.description,
    openGraph: { type: "website", locale: "vi_VN", siteName: SITE_NAME, images: seo.image ? [seo.image] : [] },
    twitter: { card: "summary_large_image" },
  };
}

/** Root layout của trang khách. Khu `/admin` có root layout riêng. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" className={cn("theme-site scroll-smooth", displayFont.variable, siteSans.variable)}>
      <body className="flex min-h-dvh flex-col">
        <a href="#noi-dung" className="fixed top-2 left-2 z-50 -translate-y-[200%] rounded-sm bg-card px-4 py-2 focus:translate-y-0">
          Đến nội dung chính
        </a>
        <NuqsAdapter>
          <SiteHeader />
          <main id="noi-dung" className="flex-1">{children}</main>
          <SiteFooter />
        </NuqsAdapter>
      </body>
    </html>
  );
}

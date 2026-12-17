import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/site/button-link";
import { Container } from "@/components/site/container";
import { RichText } from "@/components/site/rich-text";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { PageIntro } from "@/modules/services/components/page-intro";
import { pageMetadata, plainTitle } from "@/lib/site/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { about, seo } = await getSiteContent();
  return pageMetadata({
    path: "/gioi-thieu",
    title: plainTitle(about.title),
    description: about.description || seo.description,
    image: about.image || seo.image,
  });
}

export default async function AboutPage() {
  const { about } = await getSiteContent();
  return (
    <>
      <PageIntro
        crumb={{ label: "Giới thiệu", href: "/gioi-thieu" }}
        eyebrow={about.eyebrow}
        title={about.title}
        description={about.description}
        image={about.image ? { src: about.image, alt: about.imageAlt } : undefined}
      />
      <section className="border-t py-14 md:py-20">
        <Container>
          {about.body && <RichText source={about.body} className="text-xl leading-[1.75] text-card-foreground md:text-[1.375rem]" />}
          <ButtonLink href={about.ctaUrl} className={about.body ? "mt-10" : undefined}>
            {about.ctaLabel}
            <ArrowRightIcon aria-hidden />
          </ButtonLink>
          {about.imageCredits && (
            <RichText source={about.imageCredits} className="mt-16 max-w-3xl border-t pt-6 text-[0.9375rem] leading-relaxed text-muted-foreground" />
          )}
        </Container>
      </section>
    </>
  );
}

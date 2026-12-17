import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/site/button-link";
import { Container } from "@/components/site/container";
import { PartnerGrid } from "@/modules/partners/components/partner-grid";
import { getPublishedPartners } from "@/modules/partners/queries/public";
import { PageIntro } from "@/modules/services/components/page-intro";
import { pageMetadata, plainTitle } from "@/lib/site/page-metadata";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

export async function generateMetadata(): Promise<Metadata> {
  const { partners, seo } = await getSiteContent();
  return pageMetadata({
    path: "/doi-tac",
    title: plainTitle(partners.title),
    description: partners.description || seo.description,
    image: partners.image || seo.image,
  });
}

export default async function PartnersPage() {
  const [{ partners: intro }, partners] = await Promise.all([getSiteContent(), getPublishedPartners()]);
  const cta = (
    <ButtonLink href={intro.ctaUrl} className="mt-8">
      {intro.ctaLabel}
      <ArrowRightIcon aria-hidden />
    </ButtonLink>
  );
  return (
    <>
      <PageIntro
        crumb={{ label: "Đối tác", href: "/doi-tac" }}
        eyebrow={intro.eyebrow}
        title={intro.title}
        description={intro.description}
        image={intro.image ? { src: intro.image, alt: intro.imageAlt } : undefined}
      >
        {partners.length === 0 && cta}
      </PageIntro>
      {partners.length > 0 && (
        <section aria-label="Đối tác" className="border-t py-14 md:py-20">
          <Container>
            <PartnerGrid partners={partners} />
            {cta}
          </Container>
        </section>
      )}
    </>
  );
}

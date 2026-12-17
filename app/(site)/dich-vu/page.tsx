import type { Metadata } from "next";
import { Container } from "@/components/site/container";
import { Invitation } from "@/modules/site-content/components/invitation";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { getPublishedServices } from "@/modules/services/queries/public";
import { pageMetadata, plainTitle } from "@/lib/site/page-metadata";
import { PageIntro } from "@/modules/services/components/page-intro";
import { ServiceRow } from "@/modules/services/components/service-row";

export async function generateMetadata(): Promise<Metadata> {
  const { services, seo } = await getSiteContent();
  return pageMetadata({
    path: "/dich-vu",
    title: plainTitle(services.title),
    description: services.description || seo.description,
    image: services.image || seo.image,
  });
}

export default async function ServicesPage() {
  const [content, services] = await Promise.all([getSiteContent(), getPublishedServices()]);
  const { services: intro } = content;
  return (
    <>
      <PageIntro
        crumb={{ label: "Dịch vụ", href: "/dich-vu" }}
        eyebrow={intro.eyebrow}
        title={intro.title}
        description={intro.description}
        image={intro.image ? { src: intro.image, alt: intro.imageAlt } : undefined}
      />
      <section aria-labelledby="danh-sach-dich-vu" className="pb-16 md:pb-24">
        <Container>
          <h2 id="danh-sach-dich-vu" className="mb-8 text-3xl md:mb-10 md:text-4xl">{intro.listTitle}</h2>
          {services.length ? (
            <div className="border-b">
              {services.map((service, i) => (
                <ServiceRow key={service.slug} service={service} priority={i === 0} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">Nội dung đang được cập nhật.</p>
          )}
        </Container>
      </section>
      <Invitation />
    </>
  );
}

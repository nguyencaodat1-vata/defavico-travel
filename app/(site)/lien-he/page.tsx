import type { Metadata } from "next";
import { Container } from "@/components/site/container";
import { PageIntro } from "@/modules/services/components/page-intro";
import { pageMetadata, plainTitle } from "@/lib/site/page-metadata";
import { ContactCta } from "@/modules/site-content/components/contact-cta";
import { ContactDetails } from "@/modules/site-content/components/contact-details";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

export async function generateMetadata(): Promise<Metadata> {
  const { contact, seo } = await getSiteContent();
  return pageMetadata({
    path: "/lien-he",
    title: plainTitle(contact.title),
    description: contact.description || seo.description,
    image: seo.image,
  });
}

export default async function ContactPage() {
  const { contact } = await getSiteContent();
  return (
    <>
      <PageIntro crumb={{ label: "Liên hệ", href: "/lien-he" }} eyebrow={contact.eyebrow} title={contact.title} description={contact.description} />
      <section className="border-t py-14 md:py-20">
        <Container className="grid gap-12 lg:grid-cols-2 lg:gap-24">
          <ContactDetails contact={contact} />
          <ContactCta />
        </Container>
      </section>
    </>
  );
}

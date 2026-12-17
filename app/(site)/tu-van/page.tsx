import type { Metadata } from "next";
import { Suspense } from "react";
import { InquirySection, InquirySectionSkeleton } from "@/modules/inquiries/components/inquiry-section";
import { PageIntro } from "@/modules/services/components/page-intro";
import { pageMetadata, plainTitle } from "@/lib/site/page-metadata";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

export async function generateMetadata(): Promise<Metadata> {
  const { consultation, seo } = await getSiteContent();
  return pageMetadata({
    path: "/tu-van",
    title: plainTitle(consultation.title),
    description: consultation.description || seo.description,
    image: consultation.image || seo.image,
  });
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Trang gửi yêu cầu tư vấn. Phần đầu dựng sẵn; form đọc `?tour=` / `?service=` nên nằm trong Suspense. */
export default async function ConsultationPage({ searchParams }: { searchParams: SearchParams }) {
  const { consultation } = await getSiteContent();
  return (
    <>
      <PageIntro
        crumb={{ label: plainTitle(consultation.title), href: "/tu-van" }}
        eyebrow={consultation.eyebrow}
        title={consultation.title}
        description={consultation.description}
      />
      <section aria-label="Form yêu cầu tư vấn" className="border-t pt-12 pb-16 md:pt-16 md:pb-24">
        <Suspense fallback={<InquirySectionSkeleton />}>
          <InquirySection searchParams={searchParams} />
        </Suspense>
      </section>
    </>
  );
}

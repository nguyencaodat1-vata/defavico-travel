import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Container } from "@/components/site/container";
import { RichText } from "@/components/site/rich-text";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import type { SectionData } from "@/modules/site-content/schemas/sections";

export type LegalKey = "legalNotice" | "privacy" | "terms";
type LegalContent = SectionData<LegalKey>;

/** Trang pháp lý đã bật hiển thị; chưa bật thì 404. */
export async function getPublishedLegal(key: LegalKey): Promise<LegalContent> {
  const content = (await getSiteContent())[key];
  if (!content.published) notFound();
  return content;
}

export function LegalPage({ content, path }: { content: LegalContent; path: string }) {
  return (
    <article className="pt-6 pb-20 md:pt-10 md:pb-28">
      <Container>
        <Breadcrumbs items={[{ label: content.title, href: path }]} />
        <h1 className="mt-10 max-w-3xl text-[clamp(2.25rem,5.4vw,3.75rem)] wrap-break-word md:mt-14">{content.title}</h1>
        <RichText source={content.body} className="mt-10 text-[1.0625rem] leading-[1.8] md:mt-12" />
      </Container>
    </article>
  );
}

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site/page-metadata";
import { getPublishedLegal, LegalPage } from "@/modules/site-content/components/legal-page";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

const PATH = "/dieu-khoan";

export async function generateMetadata(): Promise<Metadata> {
  const [content, { seo }] = await Promise.all([getPublishedLegal("terms"), getSiteContent()]);
  return pageMetadata({ path: PATH, title: content.title, description: seo.description, image: seo.image });
}

export default async function TermsPage() {
  return <LegalPage content={await getPublishedLegal("terms")} path={PATH} />;
}

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site/page-metadata";
import { getPublishedLegal, LegalPage } from "@/modules/site-content/components/legal-page";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

const PATH = "/chinh-sach-bao-mat";

export async function generateMetadata(): Promise<Metadata> {
  const [content, { seo }] = await Promise.all([getPublishedLegal("privacy"), getSiteContent()]);
  return pageMetadata({ path: PATH, title: content.title, description: seo.description, image: seo.image });
}

export default async function PrivacyPage() {
  return <LegalPage content={await getPublishedLegal("privacy")} path={PATH} />;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/site/container";
import { JournalList } from "@/modules/posts/components/journal-list";
import { getPublishedPosts } from "@/modules/posts/queries/public";
import { Invitation } from "@/modules/site-content/components/invitation";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";
import { PageIntro } from "@/modules/services/components/page-intro";
import { pageMetadata, plainTitle } from "@/lib/site/page-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { journal, seo } = await getSiteContent();
  return pageMetadata({
    path: "/cam-nang",
    title: plainTitle(journal.title),
    description: journal.description || seo.description,
    image: seo.image,
  });
}

/** `?chu-de=` là dữ liệu theo yêu cầu nên đọc trong Suspense; trong lúc chờ hiện đủ bài. */
async function FilteredList({ searchParams }: { searchParams: PageProps<"/cam-nang">["searchParams"] }) {
  const [{ "chu-de": topic }, posts] = await Promise.all([searchParams, getPublishedPosts()]);
  return <JournalList posts={posts} activeTopic={Array.isArray(topic) ? (topic[0] ?? null) : (topic ?? null)} />;
}

export default async function JournalPage({ searchParams }: PageProps<"/cam-nang">) {
  const [{ journal }, posts] = await Promise.all([getSiteContent(), getPublishedPosts()]);
  return (
    <>
      <PageIntro crumb={{ label: "Cẩm nang", href: "/cam-nang" }} eyebrow={journal.eyebrow} title={journal.title} description={journal.description} />
      <section aria-label="Bài viết" className="pb-16 md:pb-24">
        <Container>
          <Suspense fallback={<JournalList posts={posts} activeTopic={null} />}>
            <FilteredList searchParams={searchParams} />
          </Suspense>
        </Container>
      </section>
      <Invitation />
    </>
  );
}

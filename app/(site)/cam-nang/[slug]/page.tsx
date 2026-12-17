import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Container } from "@/components/site/container";
import { RichText } from "@/components/site/rich-text";
import { SiteImage } from "@/components/site/site-image";
import { ArticleJsonLd } from "@/modules/posts/components/article-json-ld";
import { PostDate } from "@/modules/posts/components/post-date";
import { pickRelated, RelatedPosts } from "@/modules/posts/components/related-posts";
import { getPublishedPosts } from "@/modules/posts/queries/public";
import { pageMetadata } from "@/lib/site/page-metadata";
import { getSiteContent } from "@/modules/site-content/queries/get-site-content";

/**
 * Chờ dựng xong trang rồi mới trả lời, để địa chỉ không tồn tại nhận đúng mã 404 ở production (mặc định
 * Next gửi khung trang với mã 200 trước). Mục đăng sau khi build vẫn được dựng ở lần mở đầu tiên.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  // Cache Components cần ít nhất một giá trị mẫu; slug này không tồn tại nên trả 404.
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: "khong-co-bai-viet" }];
}

async function findPost(slug: string) {
  const posts = await getPublishedPosts();
  const post = posts.find((item) => item.slug === slug);
  if (!post) notFound();
  return { post, posts };
}

export async function generateMetadata({ params }: PageProps<"/cam-nang/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [{ post }, { seo }] = await Promise.all([findPost(slug), getSiteContent()]);
  return pageMetadata({
    path: `/cam-nang/${post.slug}`,
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.summary || seo.description,
    image: post.image || seo.image,
    type: "article",
    publishedTime: post.publishedAt?.toISOString(),
  });
}

export default async function ArticlePage({ params }: PageProps<"/cam-nang/[slug]">) {
  const { slug } = await params;
  const [{ post, posts }, { seo }] = await Promise.all([findPost(slug), getSiteContent()]);
  return (
    <>
      <article className="pt-6 pb-16 md:pt-10 md:pb-24">
        <Container>
          <Breadcrumbs items={[{ label: "Cẩm nang", href: "/cam-nang" }, { label: post.title, href: `/cam-nang/${post.slug}` }]} />
          <div className="mx-auto mt-10 max-w-[46rem] md:mt-14">
            <header>
              <p className="flex flex-wrap items-center gap-x-3 text-[0.9375rem] text-muted-foreground">
                {post.topic && <span className="font-semibold text-gold-strong">{post.topic}</span>}
                <PostDate date={post.publishedAt} />
              </p>
              <h1 className="mt-4 text-[clamp(2.25rem,5.4vw,3.75rem)] wrap-break-word">{post.title}</h1>
              {post.summary && <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{post.summary}</p>}
            </header>
            <div className="relative mt-10 aspect-[3/2] overflow-hidden rounded-sm bg-secondary md:mt-12">
              <SiteImage src={post.image} alt={post.imageAlt} fill preload sizes="(min-width: 768px) 736px, 100vw" className="object-cover" />
            </div>
            <RichText source={post.body} className="mt-10 max-w-none text-[1.0625rem] leading-[1.85] md:mt-12" />
          </div>
        </Container>
        <ArticleJsonLd post={post} fallbackImage={seo.image} />
      </article>
      <RelatedPosts posts={pickRelated(posts, post)} heading="Bài viết khác" />
    </>
  );
}

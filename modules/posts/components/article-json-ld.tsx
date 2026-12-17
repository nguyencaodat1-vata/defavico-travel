import { JsonLd } from "@/components/site/json-ld";
import { absoluteUrl, SITE_NAME } from "@/lib/site/url";
import type { PublicPost } from "@/modules/posts/queries/public";

/** Dữ liệu cấu trúc Article cho bài cẩm nang. */
export function ArticleJsonLd({ post, fallbackImage }: { post: PublicPost; fallbackImage?: string }) {
  const image = post.image || fallbackImage;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.title,
        ...(post.summary ? { description: post.summary } : {}),
        ...(image ? { image: [absoluteUrl(image)] } : {}),
        ...(post.publishedAt ? { datePublished: post.publishedAt.toISOString(), dateModified: post.updatedAt.toISOString() } : {}),
        mainEntityOfPage: absoluteUrl(`/cam-nang/${post.slug}`),
        author: { "@type": "Organization", name: SITE_NAME },
        publisher: { "@type": "Organization", name: SITE_NAME },
      }}
    />
  );
}

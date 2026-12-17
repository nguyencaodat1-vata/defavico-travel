import Link from "next/link";
import { SiteImage } from "@/components/site/site-image";
import type { PublicPost } from "@/modules/posts/queries/public";

/** Thẻ bài viết trong lưới. */
export function PostCard({ post }: { post: PublicPost }) {
  return (
    <article className="group relative">
      <div className="relative aspect-[3/2] overflow-hidden rounded-sm bg-secondary">
        <SiteImage
          src={post.image}
          alt={post.imageAlt}
          fill
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
        />
      </div>
      {post.topic && <p className="mt-4 text-xs font-semibold text-gold-strong">{post.topic}</p>}
      <h3 className="mt-1.5 text-2xl">
        <Link href={`/cam-nang/${post.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring">
          {post.title}
        </Link>
      </h3>
      {post.summary && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.summary}</p>}
    </article>
  );
}

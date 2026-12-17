import { Container } from "@/components/site/container";
import { PostGrid } from "@/modules/posts/components/post-grid";
import type { PublicPost } from "@/modules/posts/queries/public";

/** Tối đa ba bài khác: cùng chủ đề trước, sau đó bài mới nhất. */
export function pickRelated(posts: PublicPost[], current: PublicPost, limit = 3): PublicPost[] {
  const others = posts.filter((post) => post.id !== current.id);
  const same = others.filter((post) => current.topic && post.topic === current.topic);
  return [...same, ...others.filter((post) => !same.includes(post))].slice(0, limit);
}

export function RelatedPosts({ posts, heading }: { posts: PublicPost[]; heading: string }) {
  if (!posts.length) return null;
  return (
    <section aria-labelledby="bai-viet-khac" className="border-t bg-secondary/60 py-14 md:py-20">
      <Container>
        <h2 id="bai-viet-khac" className="mb-10 text-3xl md:text-4xl">{heading}</h2>
        <PostGrid posts={posts} />
      </Container>
    </section>
  );
}

import { PostCard } from "@/modules/posts/components/post-card";
import type { PublicPost } from "@/modules/posts/queries/public";

/** Lưới bài viết; trống thì báo ngắn thay vì để khoảng trắng. */
export function PostGrid({ posts }: { posts: PublicPost[] }) {
  if (!posts.length) return <p className="text-muted-foreground">Chưa có bài viết nào.</p>;
  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  );
}

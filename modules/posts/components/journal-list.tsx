import { slugify } from "@/lib/text/slug";
import { PostGrid } from "@/modules/posts/components/post-grid";
import { TopicFilter, type Topic } from "@/modules/posts/components/topic-filter";
import type { PublicPost } from "@/modules/posts/queries/public";

/** Các chủ đề đang có bài, theo thứ tự xuất hiện. */
export function collectTopics(posts: PublicPost[]): Topic[] {
  const seen = new Map<string, string>();
  for (const { topic } of posts) {
    const slug = slugify(topic);
    if (slug && !seen.has(slug)) seen.set(slug, topic);
  }
  return [...seen].map(([slug, label]) => ({ slug, label }));
}

/** Danh sách bài kèm bộ lọc chủ đề; bộ lọc chỉ hiện khi có từ hai chủ đề trở lên. */
export function JournalList({ posts, activeTopic }: { posts: PublicPost[]; activeTopic: string | null }) {
  const topics = collectTopics(posts);
  const active = topics.find((topic) => topic.slug === activeTopic)?.slug ?? null;
  const visible = active ? posts.filter((post) => slugify(post.topic) === active) : posts;
  return (
    <div className="space-y-10">
      {topics.length > 1 && <TopicFilter topics={topics} active={active} />}
      <PostGrid posts={visible} />
    </div>
  );
}

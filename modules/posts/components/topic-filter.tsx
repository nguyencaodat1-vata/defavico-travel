import Link from "next/link";
import { cn } from "@/lib/utils";

export type Topic = { slug: string; label: string };

/** Bộ lọc chủ đề dạng liên kết `?chu-de=`, hoạt động cả khi chưa có JavaScript. */
export function TopicFilter({ topics, active }: { topics: Topic[]; active: string | null }) {
  const item = "inline-flex min-h-11 items-center rounded-sm border px-4 text-[0.9375rem] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
  return (
    <nav aria-label="Lọc theo chủ đề">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href="/cam-nang" aria-current={active ? undefined : "true"} className={cn(item, !active ? "border-deep bg-deep text-deep-foreground" : "bg-card hover:bg-secondary")}>
            Tất cả
          </Link>
        </li>
        {topics.map((topic) => (
          <li key={topic.slug}>
            <Link
              href={`/cam-nang?chu-de=${topic.slug}`}
              aria-current={active === topic.slug ? "true" : undefined}
              className={cn(item, active === topic.slug ? "border-deep bg-deep text-deep-foreground" : "bg-card hover:bg-secondary")}
            >
              {topic.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

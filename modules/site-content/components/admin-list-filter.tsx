import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminLinkButton } from "./admin-link-button";

export type StatusFilter = "all" | "draft" | "published";

/** Đọc `?q=` và `?tt=` từ URL; giá trị lạ về mặc định. */
export function parseListParams(params: Record<string, string | string[] | undefined>): { q: string; status: StatusFilter } {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const tt = params.tt === "draft" || params.tt === "published" ? params.tt : "all";
  return { q, status: tt };
}

/** Ô tìm kiếm và lọc trạng thái, gửi bằng GET nên không cần JavaScript. */
export function AdminListFilter({ q, status, placeholder }: { q: string; status: StatusFilter; placeholder: string }) {
  return (
    <form role="search" method="get" className="mb-4 flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 basis-56">
        <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label="Tìm kiếm" maxLength={100} className="h-9 pl-8" />
      </div>
      <select
        name="tt"
        defaultValue={status}
        aria-label="Trạng thái"
        className="h-9 rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      >
        <option value="all">Mọi trạng thái</option>
        <option value="published">Đang hiển thị</option>
        <option value="draft">Bản nháp</option>
      </select>
      <Button type="submit" variant="secondary">Lọc</Button>
      {(q || status !== "all") && (
        <AdminLinkButton variant="ghost" href="?">Xóa lọc</AdminLinkButton>
      )}
    </form>
  );
}

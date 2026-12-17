import { normalizeText } from "@/lib/text/slug";

export type ListFilter = { q: string; status: "all" | "draft" | "published" };

/** Lọc danh sách quản trị theo trạng thái và từ khóa không phân biệt dấu hay hoa thường. */
export function filterRows<T extends { status: string }>(rows: T[], filter: ListFilter, text: (row: T) => string): T[] {
  const needle = normalizeText(filter.q);
  return rows.filter((row) => (filter.status === "all" || row.status === filter.status) && (!needle || normalizeText(text(row)).includes(needle)));
}

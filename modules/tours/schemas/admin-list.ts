import type { PublishStatus, TourCategory } from "@/lib/db/schemas/catalog.schema";
import { normalizeText } from "@/lib/text/slug";
import { TOUR_CATEGORIES } from "@/modules/tours/lib/categories";
import { PUBLISH_STATUSES } from "./tour";

/** Bộ lọc danh sách tour quản trị, đọc từ `?tim=`, `?trangthai=`, `?dong=`. */
export type TourListFilters = { q: string; status: PublishStatus | null; category: TourCategory | null };

export const TOUR_LIST_PATH = "/admin/tour";

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export function parseTourListParams(params: Record<string, string | string[] | undefined>): TourListFilters {
  const status = first(params.trangthai);
  const category = first(params.dong);
  return {
    q: first(params.tim).slice(0, 100),
    status: (PUBLISH_STATUSES as readonly string[]).includes(status) ? (status as PublishStatus) : null,
    category: (TOUR_CATEGORIES as readonly string[]).includes(category) ? (category as TourCategory) : null,
  };
}

export function tourListHref({ q, status, category }: TourListFilters): string {
  const query = new URLSearchParams();
  if (q) query.set("tim", q);
  if (status) query.set("trangthai", status);
  if (category) query.set("dong", category);
  const search = query.toString();
  return search ? `${TOUR_LIST_PATH}?${search}` : TOUR_LIST_PATH;
}

export function hasTourFilters(filters: TourListFilters): boolean {
  return !!filters.q || !!filters.status || !!filters.category;
}

type Searchable = { name: string; code: string | null; slug: string; route: string; status: PublishStatus; category: TourCategory };

/** Tìm không phân biệt dấu và hoa thường trong tên, mã, đường dẫn và hành trình. */
export function matchesTourFilters(tour: Searchable, { q, status, category }: TourListFilters): boolean {
  if (status && tour.status !== status) return false;
  if (category && tour.category !== category) return false;
  if (!q) return true;
  const haystack = normalizeText([tour.name, tour.code ?? "", tour.slug, tour.route].join(" "));
  return normalizeText(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

/** Cảnh báo ngắn trên danh sách: chưa có giá, số ngày lịch trình lệch với thời lượng. */
export function tourWarnings({ priceMode, durationDays, dayCount }: { priceMode: "on_request" | "from"; durationDays: number; dayCount: number }): string[] {
  const warnings: string[] = [];
  if (priceMode !== "from") warnings.push("Chưa có giá");
  if (dayCount !== durationDays) warnings.push(`Lịch trình ${dayCount}/${durationDays} ngày`);
  return warnings;
}

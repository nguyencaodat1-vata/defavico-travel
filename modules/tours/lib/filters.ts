import { normalizeText, slugify } from "@/lib/text/slug";
import type { TourCategory } from "@/lib/db/schemas/catalog.schema";
import { TOUR_CATEGORIES, TOUR_CATEGORY_LABELS } from "./categories";
import { matchesQuery } from "./search";

/** Dữ liệu tối thiểu của một tour để lọc và sắp xếp trên trình duyệt. */
export type ExplorerTour = {
  slug: string;
  name: string;
  category: TourCategory;
  durationDays: number;
  destinations: string[];
  /** Kết quả của `buildSearchText`. */
  searchText: string;
  /** Chỉ có khi tour công bố giá "từ"; còn lại `null`. */
  priceFrom: number | null;
};

export const LENGTH_RANGES = [
  { value: "1-7", label: "Đến 7 ngày", min: 1, max: 7 },
  { value: "8-10", label: "8 đến 10 ngày", min: 8, max: 10 },
  { value: "11-99", label: "Từ 11 ngày", min: 11, max: 99 },
] as const;
export type LengthValue = (typeof LENGTH_RANGES)[number]["value"];

export const SORT_OPTIONS = [
  { value: "ngan-nhat", label: "Ít ngày nhất" },
  { value: "dai-nhat", label: "Nhiều ngày nhất" },
  { value: "ten", label: "Tên A đến Z" },
  { value: "gia-thap", label: "Giá thấp đến cao" },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

/** Giá trị thô lấy từ URL; chưa kiểm tra. */
export type RawFilters = { q: string; dong: string; diemDen: string; ngay: string; sapXep: string };

/** Giá trị đã chuẩn hóa. `null` là không lọc. */
export type TourFilters = {
  q: string;
  category: TourCategory | null;
  destination: string | null;
  length: LengthValue | null;
  sort: SortValue | null;
};

/** Nhận khóa (`luxury`) hoặc nhãn cũ (`Luxury Travel`), không phân biệt dấu và hoa thường. */
export function resolveCategory(raw: string | null | undefined): TourCategory | null {
  const value = normalizeText(raw ?? "");
  if (!value) return null;
  return TOUR_CATEGORIES.find((key) => key === value || normalizeText(TOUR_CATEGORY_LABELS[key]) === value) ?? null;
}

/** Điểm đến được nhận bằng slug (`thuy-si`) hoặc tên (`Thụy Sĩ`). Trả về slug nếu có trong dữ liệu. */
export function resolveDestination(raw: string | null | undefined, available: string[]): string | null {
  const slug = slugify(raw ?? "");
  return slug && available.some((label) => slugify(label) === slug) ? slug : null;
}

export function resolveLength(raw: string | null | undefined): LengthValue | null {
  return LENGTH_RANGES.find((range) => range.value === (raw ?? "").trim())?.value ?? null;
}

export function resolveSort(raw: string | null | undefined): SortValue | null {
  return SORT_OPTIONS.find((option) => option.value === (raw ?? "").trim())?.value ?? null;
}

export function resolveFilters(raw: RawFilters, destinations: string[]): TourFilters {
  return {
    q: raw.q.trim(),
    category: resolveCategory(raw.dong),
    destination: resolveDestination(raw.diemDen, destinations),
    length: resolveLength(raw.ngay),
    sort: resolveSort(raw.sapXep),
  };
}

export function hasActiveFilters(filters: TourFilters): boolean {
  return Boolean(filters.q || filters.category || filters.destination || filters.length);
}

type Option = { value: string; label: string; count: number };
export type FilterOptions = {
  categories: Option[];
  destinations: Option[];
  lengths: Option[];
  sorts: { value: SortValue; label: string }[];
  /** Mọi tên điểm đến, dùng để nhận giá trị từ URL. */
  destinationLabels: string[];
};

/** Chỉ đưa ra các lựa chọn có ít nhất một tour. */
export function buildFilterOptions(tours: ExplorerTour[]): FilterOptions {
  const categories = TOUR_CATEGORIES.map((key) => ({
    value: key as string,
    label: TOUR_CATEGORY_LABELS[key],
    count: tours.filter((tour) => tour.category === key).length,
  })).filter((option) => option.count > 0);

  const byDestination = new Map<string, { label: string; count: number }>();
  for (const tour of tours) {
    for (const label of new Set(tour.destinations)) {
      const slug = slugify(label);
      if (!slug) continue;
      const entry = byDestination.get(slug);
      if (entry) entry.count += 1;
      else byDestination.set(slug, { label, count: 1 });
    }
  }
  const destinations = [...byDestination].map(([value, { label, count }]) => ({ value, label, count }));
  destinations.sort((a, b) => a.label.localeCompare(b.label, "vi"));

  const lengths = LENGTH_RANGES.map((range) => ({
    value: range.value as string,
    label: range.label,
    count: tours.filter((tour) => inRange(tour.durationDays, range)).length,
  })).filter((option) => option.count > 0);

  const priced = tours.filter((tour) => tour.priceFrom !== null).length;
  const sorts = SORT_OPTIONS.filter((option) => option.value !== "gia-thap" || priced > 1).map(({ value, label }) => ({ value, label }));

  return { categories, destinations, lengths, sorts, destinationLabels: destinations.map((option) => option.label) };
}

function inRange(days: number, range: { min: number; max: number }): boolean {
  return days >= range.min && days <= range.max;
}

/** Lọc và sắp xếp. Không đổi thứ tự gốc (thứ tự nhân viên sắp) khi `sort` là `null`. */
export function filterTours<T extends ExplorerTour>(tours: T[], filters: TourFilters): T[] {
  const range = LENGTH_RANGES.find((item) => item.value === filters.length);
  const result = tours.filter(
    (tour) =>
      (!filters.category || tour.category === filters.category) &&
      (!filters.destination || tour.destinations.some((label) => slugify(label) === filters.destination)) &&
      (!range || inRange(tour.durationDays, range)) &&
      matchesQuery(tour.searchText, filters.q),
  );
  return sortTours(result, filters.sort);
}

export function sortTours<T extends ExplorerTour>(tours: T[], sort: SortValue | null): T[] {
  if (!sort) return tours;
  const copy = [...tours];
  switch (sort) {
    case "ngan-nhat":
      return copy.sort((a, b) => a.durationDays - b.durationDays);
    case "dai-nhat":
      return copy.sort((a, b) => b.durationDays - a.durationDays);
    case "ten":
      return copy.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    case "gia-thap":
      return copy.sort((a, b) => (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity));
  }
}

type RelatedSource = { slug: string; category: TourCategory; destinations: string[] };

/** Tour liên quan: cùng dòng sản phẩm hoặc chung điểm đến. Nhiều điểm chung hơn thì lên trước. */
export function relatedTours<T extends RelatedSource>(current: RelatedSource, all: T[], max = 3): T[] {
  const mine = new Set(current.destinations.map(slugify));
  return all
    .filter((tour) => tour.slug !== current.slug)
    .map((tour, index) => {
      const shared = new Set(tour.destinations.map(slugify).filter((slug) => mine.has(slug))).size;
      return { tour, index, shared, sameCategory: tour.category === current.category };
    })
    .filter((item) => item.shared > 0 || item.sameCategory)
    .sort((a, b) => b.shared - a.shared || Number(b.sameCategory) - Number(a.sameCategory) || a.index - b.index)
    .slice(0, max)
    .map((item) => item.tour);
}

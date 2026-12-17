import { expect, test } from "bun:test";
import {
  buildFilterOptions,
  filterTours,
  hasActiveFilters,
  relatedTours,
  resolveCategory,
  resolveDestination,
  resolveFilters,
  resolveLength,
  resolveSort,
  type ExplorerTour,
  type TourFilters,
} from "./filters";
import { buildSearchText } from "./search";

function tour(slug: string, over: Partial<Omit<ExplorerTour, "searchText">> & { summary?: string; code?: string | null } = {}): ExplorerTour {
  const base = {
    slug,
    name: `Tour ${slug}`,
    category: "package" as const,
    durationDays: 8,
    destinations: ["Pháp"],
    priceFrom: null,
    ...over,
  };
  return { ...base, searchText: buildSearchText({ name: base.name, code: over.code ?? null, destinations: base.destinations, summary: over.summary ?? "" }) };
}

const tours = [
  tour("a", { name: "Riviera", category: "luxury", durationDays: 6, destinations: ["Pháp", "Monaco"] }),
  tour("b", { name: "Only Spain", category: "luxury", durationDays: 10, destinations: ["Tây Ban Nha"] }),
  tour("c", { name: "Hành hương", category: "pilgrimage", durationDays: 13, destinations: ["Pháp", "Bồ Đào Nha"], code: "EU009" }),
  tour("d", { name: "Bắc Âu", category: "package", durationDays: 12, destinations: ["Na Uy", "Thụy Điển"], priceFrom: 2500 }),
];

const none: TourFilters = { q: "", category: null, destination: null, length: null, sort: null };

test("nhận khóa và nhãn cũ của dòng sản phẩm", () => {
  expect(resolveCategory("luxury")).toBe("luxury");
  expect(resolveCategory("Luxury Travel")).toBe("luxury");
  expect(resolveCategory("tour hanh huong")).toBe("pilgrimage");
  expect(resolveCategory("MICE & Business")).toBe("mice");
  expect(resolveCategory("không có")).toBeNull();
  expect(resolveCategory("")).toBeNull();
});

test("nhận điểm đến bằng slug hoặc tên, bỏ giá trị không có trong dữ liệu", () => {
  const labels = ["Thụy Sĩ", "Pháp"];
  expect(resolveDestination("thuy-si", labels)).toBe("thuy-si");
  expect(resolveDestination("Thụy Sĩ", labels)).toBe("thuy-si");
  expect(resolveDestination("Nhật Bản", labels)).toBeNull();
});

test("khoảng ngày và sắp xếp chỉ nhận giá trị hợp lệ", () => {
  expect(resolveLength("8-10")).toBe("8-10");
  expect(resolveLength("5-6")).toBeNull();
  expect(resolveSort("ten")).toBe("ten");
  expect(resolveSort("bậy")).toBeNull();
});

test("resolveFilters gom giá trị thô từ URL", () => {
  const filters = resolveFilters({ q: " rome ", dong: "Private Tour", diemDen: "Pháp", ngay: "11-99", sapXep: "ten" }, ["Pháp"]);
  expect(filters).toEqual({ q: "rome", category: "private", destination: "phap", length: "11-99", sort: "ten" });
  expect(hasActiveFilters(filters)).toBe(true);
  expect(hasActiveFilters({ ...none, sort: "ten" })).toBe(false);
});

test("lọc theo từng tiêu chí", () => {
  expect(filterTours(tours, { ...none, category: "luxury" }).map((t) => t.slug)).toEqual(["a", "b"]);
  expect(filterTours(tours, { ...none, destination: "phap" }).map((t) => t.slug)).toEqual(["a", "c"]);
  expect(filterTours(tours, { ...none, length: "1-7" }).map((t) => t.slug)).toEqual(["a"]);
  expect(filterTours(tours, { ...none, length: "8-10" }).map((t) => t.slug)).toEqual(["b"]);
  expect(filterTours(tours, { ...none, length: "11-99" }).map((t) => t.slug)).toEqual(["c", "d"]);
});

test("kết hợp tiêu chí và tìm kiếm không dấu", () => {
  expect(filterTours(tours, { ...none, q: "ho tay ban nha" }).map((t) => t.slug)).toEqual([]);
  expect(filterTours(tours, { ...none, q: "tay ban nha", category: "luxury" }).map((t) => t.slug)).toEqual(["b"]);
  expect(filterTours(tours, { ...none, q: "eu009" }).map((t) => t.slug)).toEqual(["c"]);
  expect(filterTours(tours, { ...none, q: "bo dao nha", destination: "phap" }).map((t) => t.slug)).toEqual(["c"]);
});

test("giữ thứ tự gốc khi không sắp xếp, và không đổi mảng đầu vào", () => {
  const before = tours.map((t) => t.slug);
  expect(filterTours(tours, none).map((t) => t.slug)).toEqual(before);
  filterTours(tours, { ...none, sort: "dai-nhat" });
  expect(tours.map((t) => t.slug)).toEqual(before);
});

test("sắp xếp", () => {
  expect(filterTours(tours, { ...none, sort: "ngan-nhat" }).map((t) => t.slug)).toEqual(["a", "b", "d", "c"]);
  expect(filterTours(tours, { ...none, sort: "dai-nhat" }).map((t) => t.slug)).toEqual(["c", "d", "b", "a"]);
  expect(filterTours(tours, { ...none, sort: "ten" }).map((t) => t.name)).toEqual(["Bắc Âu", "Hành hương", "Only Spain", "Riviera"]);
  expect(filterTours(tours, { ...none, sort: "gia-thap" })[0]?.slug).toBe("d");
});

test("chỉ đưa ra lựa chọn có trong dữ liệu", () => {
  const options = buildFilterOptions(tours);
  expect(options.categories.map((o) => o.value)).toEqual(["luxury", "package", "pilgrimage"]);
  expect(options.categories[0]?.count).toBe(2);
  expect(options.destinations.find((o) => o.value === "phap")?.count).toBe(2);
  expect(options.destinations.map((o) => o.label)).toContain("Thụy Điển");
  expect(options.lengths.map((o) => o.value)).toEqual(["1-7", "8-10", "11-99"]);
  expect(options.sorts.map((o) => o.value)).not.toContain("gia-thap");
  expect(buildFilterOptions([tours[0]!]).lengths.map((o) => o.value)).toEqual(["1-7"]);
});

test("tour liên quan: cùng dòng hoặc chung điểm đến, tối đa 3, không gồm chính nó", () => {
  const all = [
    ...tours,
    tour("e", { category: "luxury", destinations: ["Ý"] }),
    tour("f", { category: "luxury", destinations: ["Pháp", "Monaco"] }),
    tour("g", { category: "mice", destinations: ["Đức"] }),
  ];
  const result = relatedTours(tours[0]!, all, 3).map((t) => t.slug);
  expect(result).toEqual(["f", "c", "b"]);
  expect(result).not.toContain("a");
  expect(result).not.toContain("g");
  expect(relatedTours(tours[3]!, [tours[3]!, tours[1]!], 3)).toEqual([]);
});

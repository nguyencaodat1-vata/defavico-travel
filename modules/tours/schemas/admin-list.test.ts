import { describe, expect, test } from "bun:test";
import { matchesTourFilters, parseTourListParams, tourListHref, tourWarnings } from "./admin-list";

const tour = {
  name: "Pháp – Thụy Sĩ – Ý",
  code: "EU003",
  slug: "eu003",
  route: "Paris → Zurich → Milan",
  status: "published" as const,
  category: "package" as const,
};

describe("parseTourListParams", () => {
  test("bỏ giá trị lạ", () => {
    expect(parseTourListParams({ tim: "  ý ", trangthai: "draft", dong: "cruise" })).toEqual({ q: "ý", status: "draft", category: "cruise" });
    expect(parseTourListParams({ trangthai: "xoa", dong: "space", tim: ["a", "b"] })).toEqual({ q: "a", status: null, category: null });
  });

  test("dựng lại đường dẫn, bỏ tham số trống", () => {
    expect(tourListHref({ q: "", status: null, category: null })).toBe("/admin/tour");
    expect(tourListHref({ q: "thụy sĩ", status: "published", category: null })).toBe("/admin/tour?tim=th%E1%BB%A5y+s%C4%A9&trangthai=published");
  });
});

describe("matchesTourFilters", () => {
  test("tìm không dấu theo tên, mã, hành trình", () => {
    const f = { status: null, category: null };
    expect(matchesTourFilters(tour, { ...f, q: "thuy si" })).toBe(true);
    expect(matchesTourFilters(tour, { ...f, q: "eu003" })).toBe(true);
    expect(matchesTourFilters(tour, { ...f, q: "zurich phap" })).toBe(true);
    expect(matchesTourFilters(tour, { ...f, q: "duc" })).toBe(false);
  });

  test("lọc trạng thái và dòng tour", () => {
    expect(matchesTourFilters(tour, { q: "", status: "draft", category: null })).toBe(false);
    expect(matchesTourFilters(tour, { q: "", status: null, category: "luxury" })).toBe(false);
    expect(matchesTourFilters(tour, { q: "", status: "published", category: "package" })).toBe(true);
  });
});

describe("tourWarnings", () => {
  test("chưa có giá và lịch trình lệch", () => {
    expect(tourWarnings({ priceMode: "on_request", durationDays: 12, dayCount: 8 })).toEqual(["Chưa có giá", "Lịch trình 8/12 ngày"]);
    expect(tourWarnings({ priceMode: "from", durationDays: 12, dayCount: 12 })).toEqual([]);
  });
});

import { describe, expect, test } from "bun:test";
import { filterRows } from "./filter-rows";

const rows = [
  { name: "Hồ sơ visa", status: "published" },
  { name: "Thuê xe du lịch", status: "draft" },
  { name: "Bằng lái quốc tế", status: "published" },
];

describe("filterRows", () => {
  test("ignores accents and case", () => {
    expect(filterRows(rows, { q: "HO SO", status: "all" }, (r) => r.name)).toHaveLength(1);
    expect(filterRows(rows, { q: "bang lai", status: "all" }, (r) => r.name)).toHaveLength(1);
  });
  test("combines status and text", () => {
    expect(filterRows(rows, { q: "", status: "published" }, (r) => r.name)).toHaveLength(2);
    expect(filterRows(rows, { q: "xe", status: "published" }, (r) => r.name)).toHaveLength(0);
  });
});

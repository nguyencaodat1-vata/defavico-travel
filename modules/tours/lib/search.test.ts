import { expect, test } from "bun:test";
import { buildSearchText, matchesQuery, tokenizeQuery } from "./search";

const text = buildSearchText({
  name: "Hành trình Thụy Sĩ",
  code: "EU006",
  destinations: ["Pháp", "Thụy Sĩ"],
  summary: "Dạo quanh hồ Lucerne",
});

test("tìm không phân biệt dấu và hoa thường", () => {
  expect(matchesQuery(text, "thuy si")).toBe(true);
  expect(matchesQuery(text, "THỤY SĨ")).toBe(true);
  expect(matchesQuery(text, "eu006")).toBe(true);
  expect(matchesQuery(text, "phap")).toBe(true);
  expect(matchesQuery(text, "ho lucerne")).toBe(true);
});

test("mọi từ phải khớp, thứ tự tùy ý", () => {
  expect(matchesQuery(text, "lucerne phap")).toBe(true);
  expect(matchesQuery(text, "phap tokyo")).toBe(false);
  expect(matchesQuery(text, "tokyo")).toBe(false);
});

test("ô trống khớp tất cả", () => {
  expect(matchesQuery(text, "")).toBe(true);
  expect(matchesQuery(text, "   ")).toBe(true);
  expect(tokenizeQuery("  Đà  Nẵng ")).toEqual(["da", "nang"]);
});

test("mã tour thiếu vẫn tìm được theo tên", () => {
  const noCode = buildSearchText({ name: "Only Spain", code: null, destinations: ["Tây Ban Nha"], summary: "" });
  expect(matchesQuery(noCode, "tay ban nha")).toBe(true);
  expect(matchesQuery(noCode, "null")).toBe(false);
});

test("tìm theo thành phố trong lộ trình và tiêu đề ngày", () => {
  const tour = buildSearchText({
    name: "Pháp, Ý", code: "EU001", destinations: ["Pháp", "Ý"], summary: "", category: "Tour hành hương",
    route: "PARIS · LYON", dayTitles: ["PADOVA/VENICE – ROMA"],
  });
  expect(matchesQuery(tour, "venice")).toBe(true);
  expect(matchesQuery(tour, "roma")).toBe(true);
  expect(matchesQuery(tour, "hành hương")).toBe(true);
  expect(matchesQuery(tour, "venice paris")).toBe(true);
  // "nice" không được khớp giữa chữ "venice".
  expect(matchesQuery(tour, "nice")).toBe(false);
});

import { expect, test } from "bun:test";
import type { TourDetail } from "@/modules/tours/queries/public";
import { buildTourJsonLd, formatDepartureDate, isAllCaps, itineraryMismatchNote, splitActivities, splitImages, splitRoute, tourPageDescription, tourPageTitle } from "./detail";

test("tách lộ trình thành điểm dừng đọc được", () => {
  expect(splitRoute("MONACO · GRASSE · CANNES · ÎLES DE LÉRINS · NICE")).toEqual(["Monaco", "Grasse", "Cannes", "Îles de Lérins", "Nice"]);
  expect(splitRoute("Paris → Bruxelles → Amsterdam")).toEqual(["Paris", "Bruxelles", "Amsterdam"]);
  expect(splitRoute("SAINT-JEANNET")).toEqual(["Saint-Jeannet"]);
  expect(splitRoute("")).toEqual([]);
});

test("tách hoạt động theo dấu chấm giữa", () => {
  expect(splitActivities("Bay từ Hà Nội · Nối chuyến tại Paris/CDG · Nghỉ đêm trên máy bay")).toEqual(["Bay từ Hà Nội", "Nối chuyến tại Paris/CDG", "Nghỉ đêm trên máy bay"]);
  expect(splitActivities("Đón VIP tại sân bay; nghỉ tại khách sạn.")).toEqual(["Đón VIP tại sân bay; nghỉ tại khách sạn."]);
  expect(splitActivities("")).toEqual([]);
});

test("ngày, chữ hoa, ghi chú lệch ngày", () => {
  expect(formatDepartureDate("2026-05-01")).toBe("01/05/2026");
  expect(isAllCaps("TỪ PARIS ĐẾN ROME")).toBe(true);
  expect(isAllCaps("Heritage & Prestige Journey")).toBe(false);
  expect(itineraryMismatchNote(8, 8)).toBeNull();
  expect(itineraryMismatchNote(6, 8)).toContain("6 trên 8 ngày");
  expect(itineraryMismatchNote(0, 8)).toContain("chưa được đăng");
});

const base = {
  slug: "eu001", code: "EU001", name: "Tour", coverImage: "/assets/a.jpg", coverAlt: "Ảnh bìa", destinations: ["Pháp"],
  priceMode: "on_request", priceFrom: null, currency: null,
  days: [{ dayNo: 1, title: "PARIS", activities: "A · B" }],
  images: [
    { url: "/assets/a.jpg", caption: "Ảnh A", kind: "photo" },
    { url: "/assets/m.jpg", caption: "Bản đồ", kind: "map" },
    { url: "/assets/b.jpg", caption: "Ảnh B", kind: "photo" },
  ],
} as unknown as TourDetail;

test("ảnh: bìa đứng đầu, bỏ trùng, bản đồ tách riêng", () => {
  const { photos, map } = splitImages(base);
  expect(photos.map((p) => p.url)).toEqual(["/assets/a.jpg", "/assets/b.jpg"]);
  expect(map?.url).toBe("/assets/m.jpg");
});

test("JSON-LD chỉ có offer khi giá là 'từ'", () => {
  const onRequest = buildTourJsonLd(base, "Mô tả");
  expect(onRequest["@type"]).toBe("TouristTrip");
  expect("offers" in onRequest).toBe(false);
  expect(JSON.stringify(onRequest)).toContain("Ngày 1: Paris");
  const priced = buildTourJsonLd({ ...base, priceMode: "from", priceFrom: 2500, currency: "EUR" }, "Mô tả");
  expect(priced.offers).toMatchObject({ price: 2500, priceCurrency: "EUR" });
});

test("tiêu đề trang phân biệt các tour trùng tên", () => {
  expect(tourPageTitle({ seoTitle: "", name: "Pháp – Ý", durationDays: 12, code: "EU009" })).toBe("Pháp – Ý, 12 ngày (EU009)");
  expect(tourPageTitle({ seoTitle: "Riêng", name: "Pháp – Ý", durationDays: 12, code: "EU009" })).toBe("Riêng");
});

test("mô tả không dùng khẩu hiệu viết hoa", () => {
  const tour = { seoDescription: "", summary: "HÀNH TRÌNH KHÁM PHÁ", introduction: "", durationDays: 12, nights: 11, destinations: ["Pháp", "Ý"], route: "Paris → Milan" };
  expect(tourPageDescription(tour)).toBe("Hành trình 12 ngày 11 đêm qua Pháp, Ý. Lộ trình: Paris, Milan.");
  expect(tourPageDescription({ ...tour, summary: "Nghỉ dưỡng bên biển." })).toBe("Nghỉ dưỡng bên biển.");
});

test("chú thích ảnh bìa giữ nguồn ảnh bắt buộc", () => {
  const { photos } = splitImages({ ...base, coverAlt: "Lộ Đức", images: [{ ...base.images[0]!, url: base.coverImage, kind: "photo", caption: "Lộ Đức. Ảnh: Père Igor, CC BY-SA 3.0" }] });
  expect(photos[0]!.caption).toContain("CC BY-SA 3.0");
});

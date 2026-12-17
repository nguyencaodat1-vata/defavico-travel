import { expect, test } from "bun:test";
import { formatDuration, formatTourPrice } from "./format";

test("giá", () => {
  expect(formatTourPrice({ priceMode: "on_request", priceFrom: null, currency: null })).toBe("Báo giá theo yêu cầu");
  expect(formatTourPrice({ priceMode: "from", priceFrom: 2500, currency: "EUR" }).replace(/\s/g, " ")).toBe("Từ 2.500 €/khách");
});

test("thời lượng", () => {
  expect(formatDuration(8, 7)).toBe("8 ngày 7 đêm");
  expect(formatDuration(6, null)).toBe("6 ngày");
});

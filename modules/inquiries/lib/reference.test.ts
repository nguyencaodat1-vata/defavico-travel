import { expect, test } from "bun:test";
import { generateReference, REFERENCE_ALPHABET, REFERENCE_PATTERN } from "./reference";

test("mã có dạng TV- và 8 ký tự dễ đọc", () => {
  for (let i = 0; i < 500; i++) expect(generateReference()).toMatch(REFERENCE_PATTERN);
});

test("bảng chữ không có ký tự dễ nhầm và đủ 32 ký tự", () => {
  expect(REFERENCE_ALPHABET).toHaveLength(32);
  expect(new Set(REFERENCE_ALPHABET).size).toBe(32);
  for (const ambiguous of ["0", "O", "1", "I"]) expect(REFERENCE_ALPHABET).not.toContain(ambiguous);
});

test("dùng đủ 5 bit của mỗi byte, không phụ thuộc bit cao", () => {
  expect(generateReference(() => new Uint8Array(8).fill(0))).toBe("TV-22222222");
  expect(generateReference(() => new Uint8Array(8).fill(31))).toBe("TV-ZZZZZZZZ");
  expect(generateReference(() => new Uint8Array(8).fill(255))).toBe("TV-ZZZZZZZZ");
  expect(generateReference(() => Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]))).toBe("TV-23456789");
});

test("không lặp lại trong nhiều lần sinh", () => {
  const seen = new Set(Array.from({ length: 2000 }, () => generateReference()));
  expect(seen.size).toBe(2000);
});

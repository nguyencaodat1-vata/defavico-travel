import { expect, test } from "bun:test";
import { normalizeText, slugify } from "./slug";

test("slugify bỏ dấu và ký tự đặc biệt", () => {
  expect(slugify("Đức – Séc – Hungary – Pháp")).toBe("duc-sec-hungary-phap");
  expect(slugify("  Về bên Đức Mẹ Lộ Đức ")).toBe("ve-ben-duc-me-lo-duc");
});

test("normalizeText", () => {
  expect(normalizeText("Thụy Sĩ")).toBe("thuy si");
});

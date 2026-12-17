import { expect, test } from "bun:test";
import { escapeLike, FOLD_FROM, FOLD_TO, foldText, phoneSearchDigits } from "./search";

test("bảng chuyển của translate() có cùng độ dài và chỉ ra chữ không dấu", () => {
  expect([...FOLD_FROM]).toHaveLength([...FOLD_TO].length);
  expect(FOLD_TO).toMatch(/^[a-zA-Z]+$/);
});

test("bỏ dấu tiếng Việt và tiếng Pháp, không phân biệt hoa thường", () => {
  expect(foldText("Nguyễn Thị Ánh Tuyết")).toBe("nguyen thi anh tuyet");
  expect(foldText("ĐẶNG VĂN ĐỨC")).toBe("dang van duc");
  expect(foldText("Trương Mỹ Lệ")).toBe("truong my le");
  expect(foldText("François Lefèvre")).toBe("francois lefevre");
  // Dạng tổ hợp (NFD) cũng khớp.
  expect(foldText("Nguyễn")).toBe("nguyen");
});

test("mọi chữ có dấu tiếng Việt đều được bỏ dấu", () => {
  const vowels = "aăâeêioôơuưy";
  const tones = ["̀", "́", "̉", "̃", "̣"];
  for (const v of vowels) {
    for (const t of tones) {
      const composed = (v + t).normalize("NFC");
      expect(foldText(composed)).toMatch(/^[a-z]$/);
      expect(foldText(composed.toUpperCase())).toMatch(/^[a-z]$/);
    }
  }
});

test("escapeLike thoát ký tự đại diện", () => {
  expect(escapeLike("50%_a\\b")).toBe("50\\%\\_a\\\\b");
});

test("phoneSearchDigits", () => {
  expect(phoneSearchDigits("an")).toEqual([]);
  expect(phoneSearchDigits("091")).toEqual([]);
  expect(phoneSearchDigits("0912 345 678")).toEqual(["0912345678", "912345678"]);
  expect(phoneSearchDigits("+84 912")).toEqual(["84912"]);
});

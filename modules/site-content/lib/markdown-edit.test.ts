import { describe, expect, test } from "bun:test";
import { applyMarkdown } from "./markdown-edit";

describe("applyMarkdown", () => {
  test("bold wraps the selection and keeps it selected", () => {
    const r = applyMarkdown("bold", "xin chào bạn", 4, 8);
    expect(r.value).toBe("xin **chào** bạn");
    expect(r.value.slice(r.start, r.end)).toBe("chào");
  });
  test("italic with empty selection inserts a placeholder", () => {
    const r = applyMarkdown("italic", "", 0, 0);
    expect(r.value).toBe("*chữ nghiêng*");
    expect(r.value.slice(r.start, r.end)).toBe("chữ nghiêng");
  });
  test("heading toggles on and off for the current line", () => {
    const on = applyMarkdown("heading", "một\nhai", 5, 5);
    expect(on.value).toBe("một\n## hai");
    const off = applyMarkdown("heading", on.value, on.start, on.start);
    expect(off.value).toBe("một\nhai");
  });
  test("heading replaces a list bullet", () => {
    expect(applyMarkdown("heading", "- mục", 0, 0).value).toBe("## mục");
  });
  test("list prefixes every touched non-empty line", () => {
    const r = applyMarkdown("list", "a\n\nb\nc", 0, 6);
    expect(r.value).toBe("- a\n\n- b\n- c");
  });
  test("list toggles off when all lines already have bullets", () => {
    expect(applyMarkdown("list", "- a\n- b", 0, 7).value).toBe("a\nb");
  });
  test("link selects the url part", () => {
    const r = applyMarkdown("link", "xem trang chủ", 4, 13);
    expect(r.value).toBe("xem [trang chủ](https://)");
    expect(r.value.slice(r.start, r.end)).toBe("https://");
  });
  test("image goes on its own block", () => {
    const r = applyMarkdown("image", "đoạn một\ncuối", 8, 8);
    expect(r.value).toBe("đoạn một\n\n![mô tả ảnh](https://)\n\ncuối");
    expect(r.value.slice(r.start, r.end)).toBe("https://");
  });
});

import { describe, expect, test } from "bun:test";
import { parseInline, parseRichText } from "./rich-text";

describe("parseRichText", () => {
  test("tiêu đề, danh sách, đoạn, ảnh", () => {
    const blocks = parseRichText("## Một\nđoạn a\nđoạn b\n\n- x\n- y\n\n![Paris](/assets/a.jpg)");
    expect(blocks.map((b) => b.type)).toEqual(["heading", "paragraph", "list", "image"]);
  });
  test("bỏ liên kết và ảnh nguy hiểm", () => {
    expect(parseInline("[bấm](javascript:alert(1))").some((n) => n.type === "link")).toBe(false);
    expect(parseInline("[bấm](//evil.com)").some((n) => n.type === "link")).toBe(false);
    expect(parseInline("[bấm](/\\evil.com)").some((n) => n.type === "link")).toBe(false);
    expect(parseRichText("![x](data:text/html,1)")).toEqual([]);
  });
  test("liên kết hợp lệ", () => {
    expect(parseInline("xem [tour](/tours)")).toEqual([
      { type: "text", text: "xem " },
      { type: "link", href: "/tours", text: "tour" },
    ]);
  });
});

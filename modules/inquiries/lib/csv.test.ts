import { describe, expect, test } from "bun:test";
import { CSV_BOM, csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  test("bọc ngoặc kép và nhân đôi ngoặc kép bên trong", () => {
    expect(csvCell("Nguyễn Văn An")).toBe('"Nguyễn Văn An"');
    expect(csvCell('Khách "VIP"')).toBe('"Khách ""VIP"""');
    expect(csvCell("a;b")).toBe('"a;b"');
    expect(csvCell("dòng 1\ndòng 2")).toBe('"dòng 1\ndòng 2"');
  });

  test("ô rỗng và số", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
    expect(csvCell(12)).toBe('"12"');
  });

  test.each([
    ["=HYPERLINK(\"http://x\")", "'=HYPERLINK(\"\"http://x\"\")"],
    ["+33156309316", "'+33156309316"],
    ["-2+3", "'-2+3"],
    ["@SUM(A1)", "'@SUM(A1)"],
    ["\t=1+1", "'\t=1+1"],
    ["\r=1+1", "'\r=1+1"],
    ["＝1+1", "'＝1+1"],
  ])("chặn công thức %p", (raw, inner) => {
    expect(csvCell(raw)).toBe(`"${inner}"`);
  });

  test("không động vào chữ bình thường có dấu = ở giữa", () => {
    expect(csvCell("a=b")).toBe('"a=b"');
  });
});

test("toCsv có BOM, dấu ; và xuống dòng CRLF", () => {
  expect(toCsv([["Mã", "Khách"], ["TV-ABCDEFGH", "=cmd"]])).toBe(`${CSV_BOM}"Mã";"Khách"\r\n"TV-ABCDEFGH";"'=cmd"\r\n`);
});

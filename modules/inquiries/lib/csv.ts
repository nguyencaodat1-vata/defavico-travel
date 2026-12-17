/**
 * CSV cho Excel: dấu `;` (mặc định của Excel tiếng Pháp và tiếng Việt), mọi ô đều trong ngoặc kép,
 * xuống dòng `\r\n`, kèm BOM để Excel đọc đúng UTF-8.
 */
export const CSV_DELIMITER = ";";
export const CSV_BOM = "﻿";

/**
 * Ô bắt đầu bằng các ký tự này bị Excel/Sheets hiểu là công thức (kể cả bản toàn chiều rộng mà
 * Excel tiếng Nhật chấp nhận). Thêm `'` ở đầu để luôn hiện là chữ.
 */
const FORMULA_START = /^[=+\-@\t\r\n＝＋－＠]/;

export function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (FORMULA_START.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(rows: readonly (readonly (string | number | null | undefined)[])[]): string {
  return CSV_BOM + rows.map((row) => row.map(csvCell).join(CSV_DELIMITER)).join("\r\n") + "\r\n";
}

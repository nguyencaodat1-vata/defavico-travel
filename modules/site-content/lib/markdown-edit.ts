/**
 * Phép soạn thảo cho `MarkdownField`: nhận văn bản và vùng chọn, trả văn bản mới và vùng chọn mới.
 * Chỉ tạo cú pháp mà `lib/text/rich-text.ts` hiểu.
 */
export type MarkdownAction = "heading" | "bold" | "italic" | "list" | "link" | "image";
export type MarkdownEdit = { value: string; start: number; end: number };

function wrap(value: string, start: number, end: number, marker: string, placeholder: string): MarkdownEdit {
  const selected = value.slice(start, end);
  const inner = selected || placeholder;
  const next = value.slice(0, start) + marker + inner + marker + value.slice(end);
  return { value: next, start: start + marker.length, end: start + marker.length + inner.length };
}

/** Thêm hoặc bỏ tiền tố ở mọi dòng chạm vào vùng chọn. */
function prefixLines(value: string, start: number, end: number, prefix: string, strip: RegExp): MarkdownEdit {
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  const lines = value.slice(lineStart, lineEnd).split("\n");
  const targets = lines.filter((line) => line.trim() !== "");
  const allPrefixed = targets.length > 0 && targets.every((line) => line.startsWith(prefix));
  const changed = lines
    .map((line) => {
      if (allPrefixed) return line.startsWith(prefix) ? line.slice(prefix.length) : line;
      if (line.trim() === "" && targets.length > 0) return line;
      return prefix + line.replace(strip, "");
    })
    .join("\n");
  return { value: value.slice(0, lineStart) + changed + value.slice(lineEnd), start: lineStart, end: lineStart + changed.length };
}

function insertBlock(value: string, start: number, end: number, block: string, selectText: string): MarkdownEdit {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const tail = after === "" || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  const text = lead + block + tail;
  const selStart = before.length + lead.length + block.indexOf(selectText);
  return { value: before + text + after, start: selStart, end: selStart + selectText.length };
}

export function applyMarkdown(action: MarkdownAction, value: string, start: number, end: number): MarkdownEdit {
  switch (action) {
    case "bold":
      return wrap(value, start, end, "**", "chữ đậm");
    case "italic":
      return wrap(value, start, end, "*", "chữ nghiêng");
    case "heading":
      return prefixLines(value, start, end, "## ", /^(#{1,3}\s+|[-*]\s+)/);
    case "list":
      return prefixLines(value, start, end, "- ", /^(#{1,3}\s+|[-*]\s+)/);
    case "link": {
      const label = value.slice(start, end) || "chữ hiển thị";
      const text = `[${label}](https://)`;
      const urlStart = start + label.length + 3;
      return { value: value.slice(0, start) + text + value.slice(end), start: urlStart, end: urlStart + "https://".length };
    }
    case "image":
      return insertBlock(value, start, end, "![mô tả ảnh](https://)", "https://");
  }
}

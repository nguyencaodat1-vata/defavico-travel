import { imageUrl, safeLink } from "@/modules/site-content/schemas/sections";

/**
 * Markdown giới hạn cho bài viết, dịch vụ và trang pháp lý: `## tiêu đề`, `- danh sách`,
 * `**đậm**`, `*nghiêng*`, `[chữ](liên kết)`, `![mô tả](ảnh)`. Phân tích thành cây, không bao giờ
 * sinh HTML thô nên không thể chèn script.
 */
export type Inline =
  | { type: "text"; text: string }
  | { type: "strong" | "em"; children: Inline[] }
  | { type: "link"; href: string; text: string };
export type Block =
  | { type: "heading"; level: 2 | 3; children: Inline[] }
  | { type: "paragraph"; lines: Inline[][] }
  | { type: "list"; items: Inline[][] }
  | { type: "image"; src: string; alt: string };

const INLINE = /\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^\n]+?)\*\*|\*([^*\n]+)\*/g;

export function parseInline(text: string, depth = 0): Inline[] {
  if (depth > 2) return [{ type: "text", text }];
  const out: Inline[] = [];
  let position = 0;
  const push = (value: string) => value && out.push({ type: "text", text: value });
  for (const match of text.matchAll(INLINE)) {
    push(text.slice(position, match.index));
    const [whole, label, href, strong, em] = match;
    if (label !== undefined && href !== undefined) {
      const safe = safeLink.safeParse(href);
      if (safe.success && safe.data) out.push({ type: "link", href: safe.data, text: label });
      else push(label);
    } else if (strong !== undefined) out.push({ type: "strong", children: parseInline(strong, depth + 1) });
    else if (em !== undefined) out.push({ type: "em", children: parseInline(em, depth + 1) });
    position = match.index + whole.length;
  }
  push(text.slice(position));
  return out;
}

export function parseRichText(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: Inline[][] = [];
  let list: Inline[][] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", lines: paragraph });
    if (list.length) blocks.push({ type: "list", items: list });
    paragraph = [];
    list = [];
  };
  for (const raw of source.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    const image = /^!\[([^\]]*)\]\(([^\s)]+)\)$/.exec(line);
    const item = /^[-*]\s+(.+)$/.exec(line);
    if (!line) flush();
    else if (heading) {
      flush();
      blocks.push({ type: "heading", level: heading[1]!.length === 3 ? 3 : 2, children: parseInline(heading[2]!) });
    } else if (image) {
      flush();
      const src = imageUrl.safeParse(image[2]);
      if (src.success && src.data) blocks.push({ type: "image", src: src.data, alt: image[1]! });
    } else if (item) {
      if (paragraph.length) flush();
      list.push(parseInline(item[1]!));
    } else {
      if (list.length) flush();
      paragraph.push(parseInline(line));
    }
  }
  flush();
  return blocks;
}

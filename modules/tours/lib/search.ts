import { normalizeText } from "@/lib/text/slug";

type Searchable = { name: string; code: string | null; destinations: string[]; summary: string; category?: string; route?: string; dayTitles?: string[] };

/** Bỏ dấu, chữ thường, mọi dấu câu thành khoảng trắng: `VENICE/PADOVA – ROMA` thành `venice padova roma`. */
function toWords(value: string): string {
  return normalizeText(value).replace(/[^a-z0-9]+/g, " ").trim();
}

/** Gom tên, mã, dòng sản phẩm, điểm đến, tóm tắt, lộ trình và tiêu đề từng ngày để tìm trên trình duyệt. */
export function buildSearchText({ name, code, destinations, summary, category = "", route = "", dayTitles = [] }: Searchable): string {
  return toWords([name, code ?? "", category, destinations.join(" "), summary, route, dayTitles.join(" ")].join(" "));
}

/** Tách ô tìm kiếm thành các từ đã chuẩn hóa. */
export function tokenizeQuery(query: string): string[] {
  return toWords(query).split(" ").filter(Boolean);
}

/**
 * Đúng khi cụm từ xuất hiện liền nhau, từ cuối có thể mới gõ dở. Nhiều từ không liền nhau vẫn khớp
 * nếu từng từ đều có ít nhất 4 chữ (`venice paris`). So từ đầu chữ nên "nice" không ra "Venice".
 */
export function matchesQuery(searchText: string, query: string): boolean {
  const tokens = tokenizeQuery(query);
  if (!tokens.length) return true;
  const padded = ` ${searchText}`;
  if (padded.includes(` ${tokens.join(" ")}`)) return true;
  return tokens.length > 1 && tokens.every((token) => token.length >= 4 && padded.includes(` ${token}`));
}

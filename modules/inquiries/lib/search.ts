/**
 * Tìm yêu cầu không phân biệt dấu: "nguyen" khớp "Nguyễn". Cơ sở dữ liệu không có `unaccent` nên
 * dùng `translate()` với cùng một bảng chữ ở JS và SQL.
 */
const ACCENTED =
  "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ" + "äçëïîöôûüÿñœ";

function strip(char: string): string {
  if (char === "đ") return "d";
  if (char === "œ") return "o";
  return char.normalize("NFD").replace(/\p{M}/gu, "");
}

const lower = [...new Set(ACCENTED)];
/** Ký tự có dấu (thường và hoa) và chữ không dấu tương ứng, cùng độ dài, dùng cho `translate()`. */
export const FOLD_FROM = [...lower, ...lower.map((c) => c.toUpperCase())].join("");
export const FOLD_TO = [...lower.map(strip), ...lower.map((c) => strip(c).toUpperCase())].join("");

const FOLD_MAP = new Map([...FOLD_FROM].map((c, i) => [c, FOLD_TO[i]!]));

/** Bỏ dấu rồi viết thường, khớp với `lower(translate(cột, FOLD_FROM, FOLD_TO))` trong SQL. */
export function foldText(value: string): string {
  let out = "";
  for (const char of value.normalize("NFC")) out += FOLD_MAP.get(char) ?? char;
  return out.toLowerCase();
}

/** Thoát `%`, `_`, `\` để dùng trong `LIKE`. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export const SEARCH_MAX_LENGTH = 100;

/**
 * Các mẫu số điện thoại để tìm: chữ số trong từ khóa, và bản bỏ số 0 đầu để `0912…` khớp với số
 * đã lưu dạng `+84912…`. Ít hơn 4 chữ số thì không tìm theo số.
 */
export function phoneSearchDigits(query: string): string[] {
  const digits = query.replace(/\D/g, "");
  if (digits.length < 4) return [];
  const variants = new Set([digits]);
  if (digits.startsWith("0") && digits.length > 4) variants.add(digits.replace(/^0+/, ""));
  return [...variants];
}

/** Ngày lịch của yêu cầu tư vấn: chuỗi `YYYY-MM-DD`, tính theo giờ Paris (quy ước dự án). */
const TIME_ZONE = "Europe/Paris";

const dayParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Hôm nay ở Paris, dạng `YYYY-MM-DD`. */
export function parisToday(now: Date = new Date()): string {
  const map: Record<string, string> = {};
  for (const part of dayParts.formatToParts(now)) map[part.type] = part.value;
  return `${map.year}-${map.month}-${map.day}`;
}

/** Chuỗi `YYYY-MM-DD` là một ngày có thật (loại 2026-02-30). */
export function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** `2026-12-24` → `24/12/2026`. Chuỗi không hợp lệ trả về nguyên văn. */
export function formatIsoDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

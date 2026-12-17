/** Ngày giờ trong quản trị: dd/MM/yyyy, múi giờ Europe/Paris (quy ước dự án). */
const TIME_ZONE = "Europe/Paris";

const dateTimeParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function parts(date: Date) {
  const map: Record<string, string> = {};
  for (const p of dateTimeParts.formatToParts(date)) map[p.type] = p.value;
  return map;
}

/** Ví dụ `17/12/2026`. */
export function formatDate(date: Date): string {
  const p = parts(date);
  return `${p.day}/${p.month}/${p.year}`;
}

/** Ví dụ `17/12/2026 09:05`. */
export function formatDateTime(date: Date): string {
  const p = parts(date);
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/** Thời gian đã chờ, viết gọn: `vừa xong`, `12 phút`, `3 giờ`, `2 ngày`. */
export function formatElapsed(from: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - from.getTime()) / 60_000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ`;
  return `${Math.floor(hours / 24)} ngày`;
}

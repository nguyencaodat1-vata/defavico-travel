import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Vé form chống bot: server ký thời điểm dựng form (`<ms>.<hmac>`). Gửi kèm khi nộp; vé sai chữ ký
 * hoặc nộp sớm hơn `MIN_FILL_MS` thì bị chặn lặng lẽ. Không chặn được bot kiên nhẫn, chỉ loại bot
 * gửi thẳng hoặc điền máy móc; giới hạn số lần gửi lo phần còn lại.
 */
export const MIN_FILL_MS = 3000;
/** Vé hết hạn sau 12 giờ; form tự lấy vé mới và giữ nguyên nội dung khách đã nhập. */
export const MAX_AGE_MS = 12 * 60 * 60 * 1000;
const PURPOSE = "defavico:inquiry-form:v1";

/** Khóa ký. Thiếu `BETTER_AUTH_SECRET` (chỉ khi chạy thử) thì dùng khóa ngẫu nhiên theo tiến trình. */
let fallbackSecret: string | undefined;
function defaultSecret(): string {
  const configured = process.env.BETTER_AUTH_SECRET;
  if (configured) return configured;
  fallbackSecret ??= randomBytes(32).toString("base64url");
  return fallbackSecret;
}

function sign(issuedAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`${PURPOSE}:${issuedAt}`).digest("base64url");
}

export function issueFormToken(now: number = Date.now(), secret: string = defaultSecret()): string {
  return `${now}.${sign(now, secret)}`;
}

export type FormTokenCheck = "ok" | "invalid" | "too-fast";

export function checkFormToken(token: unknown, now: number = Date.now(), secret: string = defaultSecret()): FormTokenCheck {
  if (typeof token !== "string" || token.length > 100) return "invalid";
  const match = /^(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return "invalid";
  const issuedAt = Number(match[1]);
  const expected = Buffer.from(sign(issuedAt, secret));
  const given = Buffer.from(match[2]!);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return "invalid";
  if (issuedAt > now + 60_000 || now - issuedAt > MAX_AGE_MS) return "invalid";
  return now - issuedAt < MIN_FILL_MS ? "too-fast" : "ok";
}

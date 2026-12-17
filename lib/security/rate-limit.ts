import { getRedis } from "@/lib/redis";

/** Tối đa `max` lần trong `window` giây. */
export type RateLimitRule = { window: number; max: number };

export const RATE_LIMITS = {
  /** Đăng nhập, theo IP. */
  signIn: { window: 10 * 60, max: 10 },
  /** Đăng nhập, theo email: chặn dò mật khẩu một tài khoản từ nhiều IP. */
  signInAccount: { window: 15 * 60, max: 10 },
  /** Yêu cầu hoặc dùng liên kết đặt mật khẩu, theo IP. */
  passwordReset: { window: 60 * 60, max: 10 },
  /** Email đặt mật khẩu gửi tới một địa chỉ. Vượt mức thì lặng lẽ không gửi thêm. */
  passwordResetAccount: { window: 60 * 60, max: 3 },
  /** Nhân viên tự đổi mật khẩu, theo tài khoản. */
  changePassword: { window: 10 * 60, max: 10 },
  /** Gửi yêu cầu tư vấn, theo IP. */
  inquiry: { window: 60 * 60, max: 5 },
  /**
   * Toàn website. Vượt mức này yêu cầu vẫn được lưu vào hộp thư quản trị nhưng không gửi email, để
   * người gửi rác không đóng được form với khách thật và không biến website thành máy gửi thư.
   */
  inquiryEmailGlobal: { window: 60 * 60, max: 60 },
  /** Trần tuyệt đối toàn website, bảo vệ database. */
  inquiryGlobal: { window: 60 * 60, max: 2000 },
  /** Email xác nhận gửi tới một địa chỉ. */
  inquiryConfirmation: { window: 24 * 60 * 60, max: 3 },
  /** Tải ảnh, theo nhân viên. */
  upload: { window: 10 * 60, max: 60 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitDecision = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export interface RateLimitCounter {
  increment(key: string, ttlSeconds: number): Promise<number>;
}

/** INCR rồi chỉ đặt TTL khi khóa vừa tạo, nguyên tử trên Redis. */
const INCREMENT_SCRIPT =
  "local v = redis.call('INCR', KEYS[1]); if v == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return v";

export function createMemoryCounter(now: () => number = Date.now): RateLimitCounter {
  const entries = new Map<string, { count: number; expiresAt: number }>();
  return {
    async increment(key, ttlSeconds) {
      const current = now();
      for (const [k, entry] of entries) if (entry.expiresAt <= current) entries.delete(k);
      const entry = entries.get(key);
      if (!entry) {
        entries.set(key, { count: 1, expiresAt: current + ttlSeconds * 1000 });
        return 1;
      }
      entry.count += 1;
      return entry.count;
    },
  };
}

export function createRateLimiter(counter: RateLimitCounter, now: () => number = Date.now) {
  return async (name: string, subject: string, rule: RateLimitRule): Promise<RateLimitDecision> => {
    const seconds = Math.floor(now() / 1000);
    const windowStart = seconds - (seconds % rule.window);
    const count = await counter.increment(`defavico:rl:${name}:${subject}:${windowStart}`, rule.window);
    if (count <= rule.max) return { allowed: true };
    return { allowed: false, retryAfterSeconds: Math.max(1, windowStart + rule.window - seconds) };
  };
}

let limiter: ReturnType<typeof createRateLimiter> | undefined;

function getLimiter() {
  if (limiter) return limiter;
  const redis = getRedis();
  if (!redis && process.env.NODE_ENV === "production" && process.env.ALLOW_MEMORY_RATE_LIMIT !== "1") {
    throw new Error("Thiếu UPSTASH_REDIS_REST_URL/UPSTASH_REDIS_REST_TOKEN: production bắt buộc có Redis.");
  }
  limiter = createRateLimiter(
    redis
      ? { increment: async (key, ttl) => Number(await redis.eval(INCREMENT_SCRIPT, [key], [String(ttl)])) }
      : createMemoryCounter(),
  );
  return limiter;
}

/** Tiêu thụ một lượt của quy tắc `name` cho `subject` (IP, email, id người dùng…). */
export function consumeRateLimit(name: keyof typeof RATE_LIMITS, subject: string): Promise<RateLimitDecision> {
  return getLimiter()(name, subject, RATE_LIMITS[name]);
}

/**
 * IP của khách. `x-real-ip` do Vercel đặt và client không giả được; chỉ khi thiếu mới dùng phần tử
 * đầu của `x-forwarded-for`.
 */
export function clientIp(headers: Headers): string {
  return headers.get("x-real-ip")?.trim() || headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

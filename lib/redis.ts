import { Redis } from "@upstash/redis";

let client: Redis | null | undefined;

/** Upstash Redis khi đủ hai biến môi trường, ngược lại `null` (dev dùng bộ nhớ tiến trình). */
export function getRedis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}

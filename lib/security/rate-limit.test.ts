import { describe, expect, test } from "bun:test";
import { createMemoryCounter, createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  test("chặn khi vượt hạn mức và mở lại ở cửa sổ sau", async () => {
    let now = 1_000_000;
    const limit = createRateLimiter(createMemoryCounter(() => now), () => now);
    const rule = { window: 60, max: 2 };
    expect((await limit("t", "ip", rule)).allowed).toBe(true);
    expect((await limit("t", "ip", rule)).allowed).toBe(true);
    const blocked = await limit("t", "ip", rule);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect((await limit("t", "khac", rule)).allowed).toBe(true);
    now += 61_000;
    expect((await limit("t", "ip", rule)).allowed).toBe(true);
  });
});

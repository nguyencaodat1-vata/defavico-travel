import { describe, expect, test } from "bun:test";
import { createPartnerSchema } from "./partner";

const valid = { name: "Đối tác A", logo: "", url: "https://example.com", description: "", status: "draft" as const };

describe("partner schema", () => {
  test("accepts https and empty urls", () => {
    expect(createPartnerSchema.safeParse(valid).success).toBe(true);
    expect(createPartnerSchema.safeParse({ ...valid, url: "" }).success).toBe(true);
  });
  test("rejects http, javascript and relative urls", () => {
    for (const url of ["http://example.com", "javascript:alert(1)", "/trang"]) {
      expect(createPartnerSchema.safeParse({ ...valid, url }).success).toBe(false);
    }
  });
  test("name is required and trimmed", () => {
    expect(createPartnerSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
    const r = createPartnerSchema.safeParse({ ...valid, name: "  Đối tác  " });
    expect(r.success && r.data.name).toBe("Đối tác");
  });
});

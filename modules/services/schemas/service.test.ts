import { describe, expect, test } from "bun:test";
import { createServiceSchema, updateServiceSchema } from "./service";

const valid = {
  slug: "ho-so-visa",
  title: "Hồ sơ visa",
  topic: "",
  summary: "",
  body: "## Nội dung",
  image: "/assets/a.jpg",
  status: "published" as const,
  images: [{ url: "https://example.com/a.jpg", title: "", caption: "" }],
};

describe("service schema", () => {
  test("accepts a valid service", () => {
    expect(createServiceSchema.safeParse(valid).success).toBe(true);
  });
  test("rejects a slug with accents or spaces", () => {
    const r = createServiceSchema.safeParse({ ...valid, slug: "Hồ sơ" });
    expect(r.success).toBe(false);
  });
  test("a published service needs a body, a draft does not", () => {
    const published = createServiceSchema.safeParse({ ...valid, body: "  " });
    expect(published.success ? "" : published.error.issues[0]?.path.join(".")).toBe("body");
    expect(createServiceSchema.safeParse({ ...valid, body: "", status: "draft" }).success).toBe(true);
  });
  test("rejects javascript: image urls", () => {
    expect(createServiceSchema.safeParse({ ...valid, image: "javascript:alert(1)" }).success).toBe(false);
  });
  test("update requires id and updatedAt", () => {
    expect(updateServiceSchema.safeParse(valid).success).toBe(false);
    const ok = updateServiceSchema.safeParse({ ...valid, id: crypto.randomUUID(), updatedAt: new Date().toISOString() });
    expect(ok.success).toBe(true);
  });
});

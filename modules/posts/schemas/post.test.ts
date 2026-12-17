import { describe, expect, test } from "bun:test";
import { createPostSchema } from "./post";

const valid = {
  slug: "len-lich-trinh",
  title: "Lên lịch trình",
  topic: "Gợi ý",
  summary: "",
  body: "## Mở đầu\n\nNội dung",
  image: "/assets/a.jpg",
  imageAlt: "Dãy núi",
  status: "published" as const,
  seoTitle: "",
  seoDescription: "",
};

describe("post schema", () => {
  test("accepts a valid post", () => {
    expect(createPostSchema.safeParse(valid).success).toBe(true);
  });
  test("a cover image needs alt text", () => {
    const r = createPostSchema.safeParse({ ...valid, imageAlt: "" });
    expect(r.success ? "" : r.error.issues[0]?.path.join(".")).toBe("imageAlt");
  });
  test("no image and no alt is fine", () => {
    expect(createPostSchema.safeParse({ ...valid, image: "", imageAlt: "" }).success).toBe(true);
  });
  test("published posts cannot be empty, drafts can", () => {
    expect(createPostSchema.safeParse({ ...valid, body: "" }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...valid, body: "", status: "draft" }).success).toBe(true);
  });
  test("seo limits", () => {
    expect(createPostSchema.safeParse({ ...valid, seoTitle: "x".repeat(71) }).success).toBe(false);
    expect(createPostSchema.safeParse({ ...valid, seoDescription: "x".repeat(201) }).success).toBe(false);
  });
});

import { describe, expect, test } from "bun:test";
import { countPlaceholders, legalPublishError, PLACEHOLDER_PUBLISH_MESSAGE } from "./legal";

describe("legal page publishing", () => {
  const draft = "## Mục\n\n**[CẦN BỔ SUNG: số đăng ký]**\n\n**[CẦN BỔ SUNG: người chịu trách nhiệm]**";
  test("counts placeholders", () => {
    expect(countPlaceholders(draft)).toBe(2);
    expect(countPlaceholders("## Đủ thông tin")).toBe(0);
  });
  test("refuses to publish a page with placeholders", () => {
    expect(legalPublishError({ published: true, body: draft })).toBe(PLACEHOLDER_PUBLISH_MESSAGE);
  });
  test("allows saving a draft with placeholders", () => {
    expect(legalPublishError({ published: false, body: draft })).toBeNull();
  });
  test("allows publishing a complete page", () => {
    expect(legalPublishError({ published: true, body: "## Đủ thông tin" })).toBeNull();
  });
});

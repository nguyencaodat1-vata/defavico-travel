import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { SECTION_KEYS, SECTION_LABELS, SECTION_SCHEMAS } from "@/modules/site-content/schemas/sections";
import { SECTION_FORMS, SECTION_OVERVIEW, SECTION_PUBLIC_PATHS } from "./section-fields";

function shapeKeys(schema: z.ZodType): string[] {
  return Object.keys((schema as unknown as z.ZodObject).shape);
}

describe("section forms match the schemas", () => {
  for (const key of SECTION_KEYS) {
    test(`${key}: every schema field has exactly one input`, () => {
      const names = SECTION_FORMS[key].flatMap((group) => group.fields.map((f) => f.name));
      expect([...names].sort()).toEqual(shapeKeys(SECTION_SCHEMAS[key]).sort());
    });
    test(`${key}: list items cover every item field`, () => {
      const shape = (SECTION_SCHEMAS[key] as unknown as z.ZodObject).shape as Record<string, z.ZodType>;
      for (const field of SECTION_FORMS[key].flatMap((g) => g.fields)) {
        if (field.kind !== "list") continue;
        const array = shape[field.name] as z.ZodArray<z.ZodType>;
        expect(field.fields.map((f) => f.name).sort()).toEqual(shapeKeys(array.element).sort());
        expect(array.def.element).toBeDefined();
      }
    });
  }
  test("overview lists each section once and has a public path", () => {
    const keys = SECTION_OVERVIEW.flatMap((g) => g.items.map((i) => i.key));
    expect([...keys].sort()).toEqual([...SECTION_KEYS].sort());
    for (const key of SECTION_KEYS) {
      expect(SECTION_LABELS[key]).toBeTruthy();
      expect(SECTION_PUBLIC_PATHS[key].startsWith("/")).toBe(true);
    }
  });
});

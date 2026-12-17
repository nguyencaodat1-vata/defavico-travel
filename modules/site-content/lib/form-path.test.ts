import { describe, expect, test } from "bun:test";
import { errorKey, getIn, setIn } from "./form-path";

describe("form path", () => {
  const data = { title: "A", menu: [{ label: "x" }, { label: "y" }] };
  test("reads nested values", () => {
    expect(getIn(data, ["menu", 1, "label"])).toBe("y");
    expect(getIn(data, ["menu", 5, "label"])).toBeUndefined();
  });
  test("writes without mutating the original", () => {
    const next = setIn(data, ["menu", 0, "label"], "z");
    expect(next.menu[0]?.label).toBe("z");
    expect(data.menu[0]?.label).toBe("x");
    expect(next.menu[1]).toBe(data.menu[1]);
  });
  test("replaces a whole array", () => {
    expect(setIn(data, ["menu"], []).menu).toEqual([]);
  });
  test("builds error keys like the server", () => {
    expect(errorKey(["menu", 0, "label"])).toBe("menu.0.label");
  });
});

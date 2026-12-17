import { describe, expect, test } from "bun:test";
import { moveId } from "./reorder";

describe("moveId", () => {
  const ids = ["a", "b", "c"];
  test("moves up and down", () => {
    expect(moveId(ids, "b", "up")).toEqual(["b", "a", "c"]);
    expect(moveId(ids, "b", "down")).toEqual(["a", "c", "b"]);
  });
  test("returns null at the edges and for unknown ids", () => {
    expect(moveId(ids, "a", "up")).toBeNull();
    expect(moveId(ids, "c", "down")).toBeNull();
    expect(moveId(ids, "x", "up")).toBeNull();
  });
  test("does not mutate the input", () => {
    moveId(ids, "a", "down");
    expect(ids).toEqual(["a", "b", "c"]);
  });
});

import { describe, expect, it } from "vitest";

import { toMinorUnits } from "./minor-units.ts";

describe("toMinorUnits", () => {
  it.each([
    // [typed, decimals, expected]
    ["12.5", 2, 1250],
    ["12.", 2, 1200],
    [".5", 2, 50],
    ["0.01", 2, 1],
    ["12.345", 2, 1235],
    ["980", 0, 980],
    ["12.5", 0, 13],
    ["1.234", 3, 1234],
    ["", 2, 0],
  ])("turns %j with %i decimals into %i", (typed, decimals, expected) => {
    expect(toMinorUnits(typed, decimals)).toBe(expected);
  });
});

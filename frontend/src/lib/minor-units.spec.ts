import { describe, expect, it } from "vitest";

import { toMinorUnits } from "./minor-units.ts";

describe("toMinorUnits", () => {
  it.each([
    ["12.50", 2, 1250],
    ["0.07", 2, 7],
    ["980", 0, 980],
    ["1.234", 3, 1234],
  ])("turns %j with %i decimals into %i", (amount, decimals, expected) => {
    expect(toMinorUnits(amount, decimals)).toBe(expected);
  });
});

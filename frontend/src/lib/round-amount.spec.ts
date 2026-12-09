import { describe, expect, it } from "vitest";

import { roundAmount } from "./round-amount.ts";

describe("roundAmount", () => {
  it.each([
    ["12.345", 2, "12.35"],
    ["12.344", 2, "12.34"],
    // 1.005 is 1.00499999... as a float
    ["1.005", 2, "1.01"],
    ["0.5", 0, "1"],
    ["1.2345", 3, "1.235"],
  ])("rounds %j to %i decimals as %j", (input, decimals, expected) => {
    expect(roundAmount(input, decimals)).toBe(expected);
  });
});

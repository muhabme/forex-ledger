import { describe, expect, it } from "vitest";

import { fromMinorUnits, toMinorUnits } from "./minor-units.ts";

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

describe("fromMinorUnits", () => {
  it.each([
    // [minor units, decimals, expected]
    [1250, 2, "12.50"],
    [1, 2, "0.01"],
    [50, 2, "0.50"],
    [980, 0, "980"],
    [1234, 3, "1.234"],
    [5, 3, "0.005"],
  ])("turns %i with %i decimals into %j", (amount, decimals, expected) => {
    expect(fromMinorUnits(amount, decimals)).toBe(expected);
  });
});

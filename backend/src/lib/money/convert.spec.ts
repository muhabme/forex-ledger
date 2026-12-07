import { describe, expect, it } from "@jest/globals";

import { convert } from "./convert.js";

describe("convert", () => {
  it("multiplies by the rate and rounds once", () => {
    // 10.00 EUR * 1.0856 = 10.856 USD -> 10.86
    expect(convert(1000, "EUR", "USD", "1.0856")).toBe(1086);
  });

  // Floats give 57.49999999999999 and 678.4999999999999 here
  it.each([
    [50, "1.15", 58],
    [625, "1.0856", 679],
  ])("rounds %i * %s exactly to %i", (amount, rate, expected) => {
    expect(convert(amount, "USD", "EUR", rate)).toBe(expected);
  });

  it.each([
    [1000, "JPY", "EUR", "0.0061", 610],
    [1000, "EUR", "JPY", "161.47", 1615],
    [1234, "KWD", "EUR", "2.9781", 367],
  ])(
    "converts %i %s to %s at %s into %i",
    (amount, from, to, rate, expected) => {
      expect(convert(amount, from, to, rate)).toBe(expected);
    },
  );
});

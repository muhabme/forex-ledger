import { describe, expect, it } from "vitest";

import { formatDay, formatMoney } from "./format.ts";

describe("formatMoney", () => {
  it.each([
    [1250, "EUR", 2, "€12.50"],
    [1151, "EUR", 2, "€11.51"],
    [123456, "USD", 2, "$1,234.56"],
    [980, "JPY", 0, "¥980"],
    [1234, "KWD", 3, "KWD 1.234"],
  ])(
    "shows %i %s with %i decimals as %j",
    (amount, code, decimals, expected) => {
      expect(formatMoney(amount, { code, decimals }).replace(/\s/u, " ")).toBe(
        expected,
      );
    },
  );
});

describe("formatDay", () => {
  it("shows the month and day", () => {
    expect(formatDay("2026-11-20")).toBe("Nov 20");
  });
});

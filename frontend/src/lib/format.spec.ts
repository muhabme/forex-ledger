import { describe, expect, it } from "vitest";

import { formatMoney } from "./format.ts";

describe("formatMoney", () => {
  it.each([
    [1250, "EUR", 2, "€12.50"],
    [980, "JPY", 0, "¥980"],
    [1234, "KWD", 3, "KWD 1.234"],
  ])("shows %i %s with %i decimals as %j", (amount, code, decimals, text) => {
    expect(formatMoney(amount, { code, decimals }).replace(/\s/gu, " ")).toBe(
      text,
    );
  });
});

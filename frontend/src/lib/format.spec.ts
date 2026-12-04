import { describe, expect, it } from "vitest";

import {
  findCurrency,
  formatCount,
  formatDate,
  formatDay,
  formatMoney,
} from "./format.ts";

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

describe("findCurrency", () => {
  const currencies = [{ code: "JPY", name: "Japanese Yen", decimals: 0 }];

  it("finds the currency by its code", () => {
    expect(findCurrency(currencies, "JPY")).toMatchObject({ decimals: 0 });
  });

  it("falls back to 2 decimals for a code it doesn't know", () => {
    expect(findCurrency(currencies, "EUR")).toEqual({
      code: "EUR",
      decimals: 2,
    });
  });
});

describe("formatCount", () => {
  it.each([
    [0, "0 expenses"],
    [1, "1 expense"],
    [3, "3 expenses"],
  ])("shows %i as %j", (count, expected) => {
    expect(formatCount(count, "expense")).toBe(expected);
  });
});

describe("formatDate", () => {
  it("shows the month, day and year", () => {
    expect(formatDate("2027-01-05")).toBe("Jan 5, 2027");
  });
});

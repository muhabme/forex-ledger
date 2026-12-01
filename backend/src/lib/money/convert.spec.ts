import { describe, expect, it } from "@jest/globals";

import { convert } from "./convert.js";
import {
  InvalidAmountError,
  InvalidRateError,
  UnsupportedCurrencyError,
} from "./errors.js";

describe("convert", () => {
  describe("between currencies with the same decimals", () => {
    it("multiplies by the rate and rounds once", () => {
      // 10.00 EUR × 1.0856 = 10.856 USD -> 10.86
      expect(convert(1000, "EUR", "USD", "1.0856")).toBe(1086);
    });

    it.each([
      // Cases where floating-point multiplication lands just below the half.
      [50, "1.15", 58], // 57.5 (float: 57.49999999999999)
      [625, "1.0856", 679], // 678.5 (float: 678.4999999999999)
      [100, "1.005", 101], // 100.5 (float: 100.49999999999999)
    ])("rounds %i × %s exactly to %i", (amount, rate, expected) => {
      expect(convert(amount, "USD", "EUR", rate)).toBe(expected);
    });

    it("rounds just below the half down", () => {
      // 1 × 0.4999 = 0.4999 -> 0
      expect(convert(1, "EUR", "USD", "0.4999")).toBe(0);
    });

    it("rounds half away from zero for negative amounts", () => {
      // -57.5 -> -58, and -0.4999 -> 0
      expect(convert(-50, "USD", "EUR", "1.15")).toBe(-58);
      expect(convert(-1, "USD", "EUR", "0.4999")).toBe(0);
    });

    it("converts zero to zero", () => {
      expect(convert(0, "EUR", "USD", "1.0856")).toBe(0);
    });

    it("leaves the amount unchanged at a rate of 1", () => {
      expect(convert(12345, "EUR", "EUR", "1")).toBe(12345);
    });
  });

  describe("between currencies with different decimals", () => {
    it.each([
      // 1000 JPY × 0.0061 = 6.10 EUR
      [1000, "JPY", "EUR", "0.0061", 610],
      // 10.00 EUR × 161.47 = 1614.7 JPY -> 1615
      [1000, "EUR", "JPY", "161.47", 1615],
      // 1000 JPY × 0.00205 = 2.050 KWD
      [1000, "JPY", "KWD", "0.00205", 2050],
      // 1.234 KWD × 2.9781 = 3.6749754 EUR -> 3.67
      [1234, "KWD", "EUR", "2.9781", 367],
    ])(
      "converts %i %s to %s at %s into %i",
      (amount, from, to, rate, expected) => {
        expect(convert(amount, from, to, rate)).toBe(expected);
      },
    );
  });

  describe("invalid input", () => {
    it.each(["XYZ", "eur"])("rejects the unsupported currency %j", (code) => {
      expect(() => convert(100, code, "EUR", "1")).toThrow(
        UnsupportedCurrencyError,
      );
      expect(() => convert(100, "EUR", code, "1")).toThrow(
        UnsupportedCurrencyError,
      );
    });

    it.each(["", "0", "0.000", "-1.2", "1e-5", "1,5", ".5", "5.", " 1", "abc"])(
      "rejects the rate %j",
      (rate) => {
        expect(() => convert(100, "EUR", "USD", rate)).toThrow(
          InvalidRateError,
        );
      },
    );

    it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])(
      "rejects the amount %d",
      (amount) => {
        expect(() => convert(amount, "EUR", "USD", "1")).toThrow(
          InvalidAmountError,
        );
      },
    );

    it("rejects a result too large to store exactly", () => {
      expect(() =>
        convert(Number.MAX_SAFE_INTEGER, "EUR", "JPY", "161.47"),
      ).toThrow(RangeError);
    });
  });
});

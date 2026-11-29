import { describe, expect, it } from "vitest";

import { parseAmountInput, roundAmount } from "./round-amount.ts";

describe("roundAmount", () => {
  it.each([
    // [typed, decimals, expected]
    ["12.345", 2, "12.35"],
    ["12.344", 2, "12.34"],
    ["12.3449", 2, "12.34"],
    ["1.005", 2, "1.01"], // as a float this is 1.00499999… and would round down
    ["0.995", 2, "1.00"],
    ["9.999", 2, "10.00"],
    ["12.5", 0, "13"],
    ["12.4", 0, "12"],
    ["1.2345", 3, "1.235"],
  ])("rounds %j to %i decimals as %j", (typed, decimals, expected) => {
    expect(roundAmount(typed, decimals)).toBe(expected);
  });

  it.each([
    ["12", 2, "12.00"],
    ["12.", 2, "12.00"],
    [".5", 2, "0.50"],
    ["007.1", 2, "7.10"],
    ["12.3", 3, "12.300"],
    ["0", 0, "0"],
    [" 12.3 ", 2, "12.30"],
  ])("pads %j to %i decimals as %j", (typed, decimals, expected) => {
    expect(roundAmount(typed, decimals)).toBe(expected);
  });

  it("keeps an empty field empty", () => {
    expect(roundAmount("", 2)).toBe("");
    expect(roundAmount(".", 2)).toBe("");
  });

  it.each(["abc", "-5", "1,5", "1.2.3", "1e5"])(
    "returns %j unchanged because it is not an amount",
    (typed) => {
      expect(roundAmount(typed, 2)).toBe(typed);
    },
  );
});

describe("parseAmountInput", () => {
  it.each(["", "1", "12", "12.", ".", ".5", "12.345", "007"])(
    "accepts %j while the amount is being typed",
    (text) => {
      expect(parseAmountInput(text)).toBe(text);
    },
  );

  it("turns a comma into a decimal point", () => {
    expect(parseAmountInput("12,5")).toBe("12.5");
  });

  it.each(["a", "12a", "1.2.3", "1,2,3", "-5", " 1", "1 ", "1e5", "+1"])(
    "rejects %j",
    (text) => {
      expect(parseAmountInput(text)).toBeNull();
    },
  );
});

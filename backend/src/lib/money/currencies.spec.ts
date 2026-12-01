import { describe, expect, it } from "@jest/globals";

import { getCurrency } from "./currencies.js";
import { UnsupportedCurrencyError } from "./errors.js";

describe("getCurrency", () => {
  it.each([
    ["JPY", 0],
    ["EUR", 2],
    ["KWD", 3],
  ])("returns %s with %i decimals", (code, decimals) => {
    expect(getCurrency(code)).toMatchObject({ code, decimals });
  });

  it.each(["XYZ", "eur", "BTC", "XAU", ""])(
    "throws UnsupportedCurrencyError for %j",
    (code) => {
      expect(() => getCurrency(code)).toThrow(UnsupportedCurrencyError);
      expect(() => getCurrency(code)).toThrow(
        `Unsupported currency: "${code}"`,
      );
    },
  );
});

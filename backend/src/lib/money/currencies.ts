import { CURRENCIES } from "@/modules/currencies/data/currencies.generated.js";
import type { Currency } from "@/modules/currencies/data/currency.js";

import { UnsupportedCurrencyError } from "./errors.js";

const CURRENCIES_BY_CODE: ReadonlyMap<string, Currency> = new Map(
  CURRENCIES.map((currency) => [currency.code, currency]),
);

// Codes are case-sensitive, "eur" is not supported
export function getCurrency(code: string): Currency {
  const currency = CURRENCIES_BY_CODE.get(code);

  if (currency === undefined) {
    throw new UnsupportedCurrencyError(code);
  }

  return currency;
}

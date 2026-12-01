import { IsIn } from "class-validator";

import { CURRENCIES } from "@/modules/currencies/data/currencies.generated.js";

const CURRENCY_CODES = CURRENCIES.map(({ code }) => code);

export function IsSupportedCurrency(): PropertyDecorator {
  return IsIn(CURRENCY_CODES, {
    message: "$property must be a supported currency",
  });
}

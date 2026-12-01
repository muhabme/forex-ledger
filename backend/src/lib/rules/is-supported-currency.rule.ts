import type { ValidationOptions } from "class-validator";
import { IsIn } from "class-validator";

import { CURRENCIES } from "@/modules/currencies/data/currencies.generated.js";

const CURRENCY_CODES = CURRENCIES.map(({ code }) => code);

export function IsSupportedCurrency(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return IsIn(CURRENCY_CODES, {
    message: "$property must be a supported currency",
    ...validationOptions,
  });
}

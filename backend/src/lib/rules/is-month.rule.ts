import type { ValidationOptions } from "class-validator";
import { Matches } from "class-validator";

// A month as YYYY-MM, like "2026-11"
export function IsMonth(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: "$property must be YYYY-MM",
    ...validationOptions,
  });
}

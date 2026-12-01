import type { ValidationOptions } from "class-validator";
import { ValidateBy } from "class-validator";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";

/** Accepts a YYYY-MM-DD day that is today or earlier, comparing in UTC. */
export function IsNotFutureDate(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return ValidateBy(
    {
      name: "isNotFutureDate",
      validator: {
        validate: (value: unknown) =>
          typeof value === "string" && value <= fromUtcDay(new Date()),
        defaultMessage: () => "$property must not be in the future",
      },
    },
    validationOptions,
  );
}

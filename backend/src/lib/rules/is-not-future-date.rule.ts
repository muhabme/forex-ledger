import type { ValidationOptions } from "class-validator";
import { ValidateBy } from "class-validator";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";

// The latest day it already is somewhere, since time zones run up to 14 hours
// ahead of UTC
function latestToday(): string {
  const date = new Date();

  date.setUTCDate(date.getUTCDate() + 1);

  return fromUtcDay(date);
}

// Accepts a YYYY-MM-DD day up to one day past today in UTC. The server doesn't
// know the user's time zone, and their today can be tomorrow in UTC
export function IsNotFutureDate(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return ValidateBy(
    {
      name: "isNotFutureDate",
      validator: {
        validate: (value: unknown) =>
          typeof value === "string" && value <= latestToday(),
        defaultMessage: () => "$property must not be in the future",
      },
    },
    validationOptions,
  );
}

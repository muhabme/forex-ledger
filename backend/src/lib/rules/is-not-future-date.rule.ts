import { ValidateBy } from "class-validator";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";

export function IsNotFutureDate(): PropertyDecorator {
  return ValidateBy({
    name: "isNotFutureDate",
    validator: {
      validate: (value: unknown) =>
        typeof value === "string" && value <= fromUtcDay(new Date()),
      defaultMessage: () => "$property must not be in the future",
    },
  });
}

import { ValidateBy } from "class-validator";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";

// +1 day since some time zones are ahead of UTC
function latestToday(): string {
  const date = new Date();

  date.setUTCDate(date.getUTCDate() + 1);

  return fromUtcDay(date);
}

export function IsNotFutureDate(): PropertyDecorator {
  return ValidateBy({
    name: "isNotFutureDate",
    validator: {
      validate: (value: unknown) =>
        typeof value === "string" && value <= latestToday(),
      defaultMessage: () => "$property must not be in the future",
    },
  });
}

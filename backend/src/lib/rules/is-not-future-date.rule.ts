import { ValidateBy } from "class-validator";

export function IsNotFutureDate(): PropertyDecorator {
  return ValidateBy({
    name: "isNotFutureDate",
    validator: {
      validate: (value: unknown) =>
        typeof value === "string" &&
        value <= new Date().toISOString().slice(0, 10),
      defaultMessage: () => "$property must not be in the future",
    },
  });
}

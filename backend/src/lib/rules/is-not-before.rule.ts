import { ValidateBy } from "class-validator";

export function IsNotBefore(day: string): PropertyDecorator {
  return ValidateBy({
    name: "isNotBefore",
    constraints: [day],
    validator: {
      validate: (value: unknown) => typeof value === "string" && value >= day,
      defaultMessage: () => `$property must not be before ${day}`,
    },
  });
}

import { Matches } from "class-validator";

export function IsMonth(): PropertyDecorator {
  return Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: "$property must be YYYY-MM",
  });
}

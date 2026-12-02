import { IsISO8601, Matches } from "class-validator";

// A real calendar day as YYYY-MM-DD, so "2026-02-30" fails
export function IsDay(): PropertyDecorator {
  return (target, propertyName) => {
    Matches(/^\d{4}-\d{2}-\d{2}$/, {
      message: "$property must be YYYY-MM-DD",
    })(target, propertyName);
    IsISO8601({ strict: true }, { message: "$property must be a real day" })(
      target,
      propertyName,
    );
  };
}

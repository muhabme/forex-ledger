import type { ValidationError } from "@nestjs/common";
import { BadRequestException } from "@nestjs/common";

export interface FieldError {
  property: string;
  constraints: Record<string, string>;
}

/** Thrown by the global ValidationPipe when a request fails its class-validator rules. */
export class ValidationException extends BadRequestException {
  readonly errors: FieldError[];

  constructor(validationErrors: ValidationError[]) {
    super("The given data was invalid.");
    this.name = "ValidationException";
    this.errors = validationErrors.map(({ property, constraints }) => ({
      property,
      constraints: constraints ?? {},
    }));
  }
}

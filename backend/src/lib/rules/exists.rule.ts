import { Injectable } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import type {
  ValidationArguments,
  ValidatorConstraintInterface,
} from "class-validator";
import {
  isMongoId,
  registerDecorator,
  ValidatorConstraint,
} from "class-validator";
import type { Connection } from "mongoose";

// Nest creates this rule (see useContainer in bootstrap.ts), so it can reach
// the database
@ValidatorConstraint({ name: "exists", async: true })
@Injectable()
export class ExistsRule implements ValidatorConstraintInterface {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async validate(value: unknown, { constraints }: ValidationArguments) {
    if (!isMongoId(value)) {
      return false;
    }

    const [modelName] = constraints as [string];
    const document = await this.connection
      .model(modelName)
      .exists({ _id: value });

    return document !== null;
  }

  defaultMessage({ property, constraints }: ValidationArguments): string {
    const [modelName] = constraints as [string];

    return `${property} must be the id of an existing ${modelName.toLowerCase()}`;
  }
}

export function Exists(modelName: string): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      target: target.constructor,
      propertyName: String(propertyName),
      constraints: [modelName],
      validator: ExistsRule,
    });
  };
}

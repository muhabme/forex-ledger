import { Injectable } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import type {
  ValidationArguments,
  ValidationOptions,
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

  defaultMessage({ property }: ValidationArguments): string {
    return `${property} must be the id of an existing ${property.replace(/Id$/, "")}`;
  }
}

// The id of an existing document, used as @Exists(Category.name)
export function Exists(
  modelName: string,
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target, propertyName) => {
    registerDecorator({
      target: target.constructor,
      propertyName: String(propertyName),
      options: validationOptions,
      constraints: [modelName],
      validator: ExistsRule,
    });
  };
}

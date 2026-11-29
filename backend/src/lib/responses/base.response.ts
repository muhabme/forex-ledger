import type { ClassConstructor } from "class-transformer";
import { plainToInstance } from "class-transformer";

// Only has a static member, but response classes extend it to inherit from()
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export abstract class BaseResponse {
  // Copies only the properties the response class marks with @Expose()
  static from<T extends BaseResponse>(
    this: ClassConstructor<T>,
    source: object,
  ): T {
    return plainToInstance(this, source, { excludeExtraneousValues: true });
  }
}

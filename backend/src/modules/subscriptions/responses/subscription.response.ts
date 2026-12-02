import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform } from "class-transformer";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";
import { BaseResponse } from "@/lib/responses/base.response.js";
import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";

export class SubscriptionResponse extends BaseResponse {
  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
  @Expose()
  id!: string;

  @ApiProperty({ example: "Netflix" })
  @Expose()
  name!: string;

  @ApiProperty({
    description: "In the currency's minor units, so EUR 15.99 is 1599.",
    example: 1599,
  })
  @Expose()
  price!: number;

  @ApiProperty({ example: "EUR" })
  @Expose()
  currency!: string;

  @ApiProperty({ enum: BillingCycle, example: BillingCycle.MONTHLY })
  @Expose()
  billingCycle!: BillingCycle;

  @ApiProperty({ example: "2026-12-15", format: "date" })
  @Expose()
  @Transform(({ value }: { value: Date }) => fromUtcDay(value))
  nextBillingDate!: string;

  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
  @Expose()
  @Transform(({ obj }: { obj: { category: unknown } }) => String(obj.category))
  categoryId!: string;
}

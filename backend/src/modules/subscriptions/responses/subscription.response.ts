import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform } from "class-transformer";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";
import { BaseResponse } from "@/lib/responses/base.response.js";
import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";

export class SubscriptionResponse extends BaseResponse {
  @ApiProperty({ example: "6b0c8140ca3fb4a1e3608ba2" })
  @Expose()
  id!: string;

  @ApiProperty({ example: "Netflix" })
  @Expose()
  name!: string;

  @ApiProperty({
    description: "In the currency's minor units.",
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

  @ApiProperty({ example: "6b0c8140ca3fb4a1e3608ba2" })
  @Expose()
  @Transform(({ obj }: { obj: { category: unknown } }) => String(obj.category))
  categoryId!: string;
}

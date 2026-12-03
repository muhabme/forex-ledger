import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from "class-validator";

import { Exists } from "@/lib/rules/exists.rule.js";
import { IsDay } from "@/lib/rules/is-day.rule.js";
import { IsNotBefore } from "@/lib/rules/is-not-before.rule.js";
import { IsSupportedCurrency } from "@/lib/rules/is-supported-currency.rule.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";
import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";

export class CreateSubscriptionRequest {
  @ApiProperty({ example: "Netflix", maxLength: 100 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({
    description: "A positive integer in minor units.",
    example: 1599,
    minimum: 1,
  })
  @IsInt()
  @IsPositive()
  @Max(Number.MAX_SAFE_INTEGER)
  price!: number;

  @ApiProperty({
    description: "A code from GET /api/currencies.",
    example: "EUR",
  })
  @IsSupportedCurrency()
  currency!: string;

  @ApiProperty({ enum: BillingCycle, example: BillingCycle.MONTHLY })
  @IsEnum(BillingCycle)
  billingCycle!: BillingCycle;

  @ApiProperty({
    description:
      "YYYY-MM-DD. Monthly and yearly charges stay on this day of the month, or the month's last day.",
    example: "2026-12-15",
    format: "date",
  })
  @IsDay()
  // Frankfurter has no rates before this day, so nothing could be charged
  @IsNotBefore("1999-01-04")
  nextBillingDate!: string;

  @ApiProperty({
    description: "A category id from GET /api/categories.",
    example: "6b0c8140ca3fb4a1e3608ba2",
  })
  @Exists(Category.name)
  categoryId!: string;
}

import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  MaxLength,
} from "class-validator";

import { Exists } from "@/lib/rules/exists.rule.js";
import { IsDay } from "@/lib/rules/is-day.rule.js";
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
    description:
      "A positive integer in the currency's minor units, so EUR 15.99 is 1599.",
    example: 1599,
    minimum: 1,
  })
  @IsInt()
  @IsPositive()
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
      "The day of the next charge as YYYY-MM-DD. Monthly and yearly charges stay on this day of the month, or the last day of shorter months.",
    example: "2026-12-15",
    format: "date",
  })
  @IsDay()
  nextBillingDate!: string;

  @ApiProperty({
    description:
      "The category its charges are filed under, from GET /api/categories.",
    example: "6745a1c2e4b0a1b2c3d4e5f6",
  })
  @Exists(Category.name)
  categoryId!: string;
}

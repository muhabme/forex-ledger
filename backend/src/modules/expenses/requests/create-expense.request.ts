import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";

import { Exists } from "@/lib/rules/exists.rule.js";
import { IsNotFutureDate } from "@/lib/rules/is-not-future-date.rule.js";
import { Category } from "@/modules/categories/schemas/category.schema.js";
import { CURRENCIES } from "@/modules/currencies/data/currencies.generated.js";

const CURRENCY_CODES = CURRENCIES.map(({ code }) => code);

export class CreateExpenseRequest {
  @ApiProperty({
    description:
      "A positive integer in the currency's minor units, so EUR 12.50 is 1250.",
    example: 1250,
    minimum: 1,
  })
  @IsInt()
  @IsPositive()
  amount!: number;

  @ApiProperty({
    description: "A code from GET /api/currencies.",
    example: "EUR",
  })
  @IsIn(CURRENCY_CODES, { message: "currency must be a supported currency" })
  currency!: string;

  @ApiProperty({
    description:
      "The day of the expense as YYYY-MM-DD, today or earlier (UTC).",
    example: "2026-11-20",
    format: "date",
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "date must be YYYY-MM-DD" })
  @IsISO8601({ strict: true }, { message: "date must be a real day" })
  @IsNotFutureDate()
  date!: string;

  @ApiProperty({
    description: "The id of a category from GET /api/categories.",
    example: "6745a1c2e4b0a1b2c3d4e5f6",
  })
  @Exists(Category.name)
  categoryId!: string;

  @ApiPropertyOptional({ example: "Lunch", maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;
}

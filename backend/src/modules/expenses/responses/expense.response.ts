import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class ExpenseResponse extends BaseResponse {
  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
  @Expose()
  id!: string;

  @ApiProperty({
    description: "In the currency's minor units, so EUR 12.50 is 1250.",
    example: 1250,
  })
  @Expose()
  amount!: number;

  @ApiProperty({ example: "EUR" })
  @Expose()
  currency!: string;

  @ApiProperty({
    description: "The day of the expense as YYYY-MM-DD.",
    example: "2026-11-20",
    format: "date",
  })
  @Expose()
  @Transform(({ value }: { value: Date }) => value.toISOString().slice(0, 10))
  date!: string;

  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
  @Expose()
  @Transform(({ obj }: { obj: { category: unknown } }) => String(obj.category))
  categoryId!: string;

  @ApiProperty({ type: String, nullable: true, example: "Lunch" })
  @Expose()
  @Transform(({ value }: { value: string | undefined }) => value ?? null)
  description!: string | null;
}

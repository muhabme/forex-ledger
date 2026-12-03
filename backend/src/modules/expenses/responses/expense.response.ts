import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform } from "class-transformer";
import type { Types } from "mongoose";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";
import { BaseResponse } from "@/lib/responses/base.response.js";

export class ExpenseResponse extends BaseResponse {
  @ApiProperty({ example: "6b0c8140ca3fb4a1e3608ba2" })
  @Expose()
  id!: string;

  @ApiProperty({
    description: "In the currency's minor units.",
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
  @Transform(({ value }: { value: Date }) => fromUtcDay(value))
  date!: string;

  @ApiProperty({ example: "6b0c8140ca3fb4a1e3608ba2" })
  @Expose()
  @Transform(({ obj }: { obj: { category: unknown } }) => String(obj.category))
  categoryId!: string;

  @ApiProperty({ type: String, nullable: true, example: "Lunch" })
  @Expose()
  @Transform(({ value }: { value: string | undefined }) => value ?? null)
  description!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "Set when a subscription charge created it.",
    example: null,
  })
  @Expose()
  @Transform(({ obj }: { obj: { subscription?: Types.ObjectId } }) =>
    obj.subscription === undefined ? null : String(obj.subscription),
  )
  subscriptionId!: string | null;

  @ApiProperty({ description: "The ledger's home currency.", example: "EGP" })
  @Expose()
  homeCurrency!: string;

  @ApiProperty({
    description:
      "The amount converted to the home currency, in its minor units.",
    example: 66404,
  })
  @Expose()
  homeAmount!: number;

  @ApiProperty({
    description: "Home currency units per one unit of `currency`, as a string.",
    example: "53.1234",
  })
  @Expose()
  rate!: string;

  @ApiProperty({
    description: "YYYY-MM-DD, earlier than date on weekends and holidays.",
    example: "2026-11-20",
    format: "date",
  })
  @Expose()
  @Transform(({ value }: { value: Date }) => fromUtcDay(value))
  rateDate!: string;

  @ApiProperty({
    description:
      "An earlier rate was used because Frankfurter was down, replaced later.",
    example: false,
  })
  @Expose()
  provisional!: boolean;
}

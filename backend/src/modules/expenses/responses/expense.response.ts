import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform } from "class-transformer";
import type { Types } from "mongoose";

import { fromUtcDay } from "@/lib/helpers/utc-day.js";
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
  @Transform(({ value }: { value: Date }) => fromUtcDay(value))
  date!: string;

  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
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
    description:
      "The subscription whose charge created the expense. null for expenses entered by hand.",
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
      "The amount converted to the home currency, in its minor units, so EGP 664.04 is 66404.",
    example: 66404,
  })
  @Expose()
  homeAmount!: number;

  @ApiProperty({
    description:
      "Units of the home currency per one unit of `currency`, as published by Frankfurter. A string so no digits are lost.",
    example: "53.1234",
  })
  @Expose()
  rate!: string;

  @ApiProperty({
    description:
      "The day the rate is from as YYYY-MM-DD: the expense's date, or the last earlier day with a rate (weekends, holidays).",
    example: "2026-11-20",
    format: "date",
  })
  @Expose()
  @Transform(({ value }: { value: Date }) => fromUtcDay(value))
  rateDate!: string;

  @ApiProperty({
    description:
      "True when Frankfurter could not be reached and the last saved earlier rate was used; it is replaced once Frankfurter answers again.",
    example: false,
  })
  @Expose()
  provisional!: boolean;
}

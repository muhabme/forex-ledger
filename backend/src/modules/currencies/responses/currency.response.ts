import { ApiProperty } from "@nestjs/swagger";
import { Expose } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class CurrencyResponse extends BaseResponse {
  @ApiProperty({ description: "ISO 4217 currency code.", example: "EUR" })
  @Expose()
  code!: string;

  @ApiProperty({ description: "English currency name.", example: "Euro" })
  @Expose()
  name!: string;

  @ApiProperty({
    description:
      "Digits after the decimal point (ISO 4217 minor units). Amounts are sent as integers in these units, so EUR 12.50 is 1250.",
    example: 2,
    minimum: 0,
  })
  @Expose()
  decimals!: number;
}

import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class SettingsResponse extends BaseResponse {
  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "The currency every amount is converted to; null until the user picks one.",
    example: "EUR",
  })
  @Expose()
  @Transform(({ value }: { value: string | undefined }) => value ?? null)
  homeCurrency!: string | null;
}

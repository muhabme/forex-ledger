import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class SettingsResponse extends BaseResponse {
  @ApiProperty({
    type: String,
    nullable: true,
    description: "null until one is picked.",
    example: "EUR",
  })
  @Expose()
  @Transform(({ value }: { value: string | undefined }) => value ?? null)
  homeCurrency!: string | null;
}

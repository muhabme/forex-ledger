import { ApiProperty } from "@nestjs/swagger";
import { Expose } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class HealthCheckResponse extends BaseResponse {
  @ApiProperty({ enum: ["ok"], example: "ok" })
  @Expose()
  status!: "ok";

  @ApiProperty({
    enum: ["up"],
    example: "up",
    description: "The MongoDB connection is open.",
  })
  @Expose()
  database!: "up";
}

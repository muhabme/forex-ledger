import { ApiProperty } from "@nestjs/swagger";
import { Expose } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class CategoryResponse extends BaseResponse {
  @ApiProperty({ example: "6b0c8140ca3fb4a1e3608ba2" })
  @Expose()
  id!: string;

  @ApiProperty({ example: "Groceries" })
  @Expose()
  name!: string;
}

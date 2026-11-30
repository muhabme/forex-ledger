import { ApiProperty } from "@nestjs/swagger";
import { Expose } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class CategoryResponse extends BaseResponse {
  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
  @Expose()
  id!: string;

  @ApiProperty({ example: "Groceries" })
  @Expose()
  name!: string;
}

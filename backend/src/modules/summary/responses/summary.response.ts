import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform, Type } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class CategoryTotalResponse extends BaseResponse {
  @ApiProperty({ example: "6b0c8140ca3fb4a1e3608ba2" })
  @Expose()
  // Read the raw value, class-transformer would copy the ObjectId
  @Transform(({ obj }: { obj: { categoryId: unknown } }) =>
    String(obj.categoryId),
  )
  categoryId!: string;

  @ApiProperty({ example: "Groceries" })
  @Expose()
  name!: string;

  @ApiProperty({
    description: "In the home currency's minor units.",
    example: 3500,
  })
  @Expose()
  total!: number;

  @ApiProperty({ description: "How many expenses it adds up.", example: 2 })
  @Expose()
  count!: number;
}

export class SummaryResponse extends BaseResponse {
  @ApiProperty({ example: "2026-11" })
  @Expose()
  month!: string;

  @ApiProperty({ example: "EUR" })
  @Expose()
  homeCurrency!: string;

  @ApiProperty({
    description: "In the home currency's minor units.",
    example: 12300,
  })
  @Expose()
  total!: number;

  @ApiProperty({
    description: "Some expense uses a provisional rate.",
    example: false,
  })
  @Expose()
  provisional!: boolean;

  @ApiProperty({
    description: "Largest first.",
    type: [CategoryTotalResponse],
  })
  @Expose()
  @Type(() => CategoryTotalResponse)
  categories!: CategoryTotalResponse[];
}

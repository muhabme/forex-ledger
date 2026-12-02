import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform, Type } from "class-transformer";

import { BaseResponse } from "@/lib/responses/base.response.js";

export class CategoryTotalResponse extends BaseResponse {
  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
  @Expose()
  // Reads the raw value: class-transformer would copy the ObjectId into a new one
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
    description:
      "All expenses of the month, in the home currency's minor units.",
    example: 12300,
  })
  @Expose()
  total!: number;

  @ApiProperty({
    description:
      "True when an expense uses a provisional rate, so the totals can still change.",
    example: false,
  })
  @Expose()
  provisional!: boolean;

  @ApiProperty({
    description:
      "Only categories with expenses that month, largest total first.",
    type: [CategoryTotalResponse],
  })
  @Expose()
  @Type(() => CategoryTotalResponse)
  categories!: CategoryTotalResponse[];
}

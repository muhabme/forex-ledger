import { ApiProperty } from "@nestjs/swagger";
import { Expose, Transform, Type } from "class-transformer";
import type { Types } from "mongoose";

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

export class SubscriptionTotalResponse extends BaseResponse {
  @ApiProperty({ example: "6745a1c2e4b0a1b2c3d4e5f6" })
  @Expose()
  @Transform(({ obj }: { obj: { subscriptionId: Types.ObjectId } }) =>
    String(obj.subscriptionId),
  )
  subscriptionId!: string;

  @ApiProperty({
    description:
      "The subscription's name, or the name its charges had if it was deleted.",
    example: "Netflix",
  })
  @Expose()
  name!: string;

  @ApiProperty({
    description: "In the home currency's minor units.",
    example: 1599,
  })
  @Expose()
  total!: number;

  @ApiProperty({ description: "How many charges it adds up.", example: 1 })
  @Expose()
  count!: number;
}

export class SubscriptionsSummaryResponse extends BaseResponse {
  @ApiProperty({
    description: "All subscription charges of the month.",
    example: 1599,
  })
  @Expose()
  total!: number;

  @ApiProperty({
    description: "Only subscriptions charged that month, largest total first.",
    type: [SubscriptionTotalResponse],
  })
  @Expose()
  @Type(() => SubscriptionTotalResponse)
  items!: SubscriptionTotalResponse[];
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
      "Everything spent that month, categories and subscriptions together, in the home currency's minor units.",
    example: 13899,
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
      "Expenses entered by hand, per category. Only categories with expenses that month, largest total first.",
    type: [CategoryTotalResponse],
  })
  @Expose()
  @Type(() => CategoryTotalResponse)
  categories!: CategoryTotalResponse[];

  @ApiProperty({
    description: "Subscription charges, per subscription.",
    type: SubscriptionsSummaryResponse,
  })
  @Expose()
  @Type(() => SubscriptionsSummaryResponse)
  subscriptions!: SubscriptionsSummaryResponse;
}

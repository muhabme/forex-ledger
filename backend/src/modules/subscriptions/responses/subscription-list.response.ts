import { ApiProperty } from "@nestjs/swagger";
import { Expose, Type } from "class-transformer";

import { SubscriptionResponse } from "@/modules/subscriptions/responses/subscription.response.js";

export class EstimateResponse {
  @ApiProperty({ example: "GBP" })
  @Expose()
  homeCurrency!: string;

  @ApiProperty({
    description: "In the home currency's minor units.",
    example: 1371,
  })
  @Expose()
  amount!: number;

  @ApiProperty({
    description: "An older saved rate was used, Frankfurter was down.",
    example: false,
  })
  @Expose()
  provisional!: boolean;
}

export class SubscriptionListResponse extends SubscriptionResponse {
  @ApiProperty({
    type: EstimateResponse,
    nullable: true,
    description:
      "The next charge in the home currency at today's rate. null without a home currency or a rate.",
  })
  @Expose()
  @Type(() => EstimateResponse)
  estimate!: EstimateResponse | null;
}

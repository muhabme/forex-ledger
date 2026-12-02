import { Body, Controller, Get, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { CreateSubscriptionRequest } from "@/modules/subscriptions/requests/create-subscription.request.js";
import { SubscriptionResponse } from "@/modules/subscriptions/responses/subscription.response.js";
import { SubscriptionsService } from "@/modules/subscriptions/services/subscriptions.service.js";

@ApiTags("Subscriptions")
@Controller("subscriptions")
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get()
  @ApiOperation({
    summary: "List the subscriptions",
    description: "Every subscription, the next one due first.",
  })
  @ApiOkResponse({
    description: "The subscriptions.",
    type: [SubscriptionResponse],
  })
  async findAll(): Promise<SubscriptionResponse[]> {
    const subscriptions = await this.subscriptionsService.findAll();

    return subscriptions.map((subscription) =>
      SubscriptionResponse.from(subscription),
    );
  }

  @Post()
  @ApiOperation({ summary: "Add a subscription" })
  @ApiCreatedResponse({
    description: "The new subscription.",
    type: SubscriptionResponse,
  })
  @ApiBadRequestResponse({
    description:
      "The body failed validation. errors lists every invalid property.",
    type: ErrorResponse,
  })
  async create(
    @Body() request: CreateSubscriptionRequest,
  ): Promise<SubscriptionResponse> {
    return SubscriptionResponse.from(
      await this.subscriptionsService.create(request),
    );
  }
}

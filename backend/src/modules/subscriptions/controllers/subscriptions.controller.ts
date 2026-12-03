import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import { ParseObjectIdPipe } from "@nestjs/mongoose";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import type { Types } from "mongoose";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { CreateSubscriptionRequest } from "@/modules/subscriptions/requests/create-subscription.request.js";
import { UpdateSubscriptionRequest } from "@/modules/subscriptions/requests/update-subscription.request.js";
import { SubscriptionResponse } from "@/modules/subscriptions/responses/subscription.response.js";
import { SubscriptionListResponse } from "@/modules/subscriptions/responses/subscription-list.response.js";
import { SubscriptionsService } from "@/modules/subscriptions/services/subscriptions.service.js";

@ApiTags("Subscriptions")
@Controller("subscriptions")
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get()
  @ApiOperation({
    summary: "List the subscriptions",
    description: "Next charge first.",
  })
  @ApiOkResponse({ type: [SubscriptionListResponse] })
  async findAll(): Promise<SubscriptionListResponse[]> {
    const subscriptions = await this.subscriptionsService.findAll();
    const estimates =
      await this.subscriptionsService.estimateNextCharges(subscriptions);

    return subscriptions.map((subscription, index) =>
      SubscriptionListResponse.from({
        ...subscription.toObject({ virtuals: true }),
        estimate: estimates[index] ?? null,
      }),
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a subscription" })
  @ApiOkResponse({ type: SubscriptionResponse })
  @ApiBadRequestResponse({ description: "Invalid id", type: ErrorResponse })
  @ApiNotFoundResponse({
    description: "Subscription not found",
    type: ErrorResponse,
  })
  async findById(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<SubscriptionResponse> {
    return SubscriptionResponse.from(
      await this.subscriptionsService.findById(id),
    );
  }

  @Post()
  @ApiOperation({
    summary: "Add a subscription",
    description: "Also charges anything already due.",
  })
  @ApiCreatedResponse({ type: SubscriptionResponse })
  @ApiBadRequestResponse({ description: "Invalid body", type: ErrorResponse })
  async create(
    @Body() request: CreateSubscriptionRequest,
  ): Promise<SubscriptionResponse> {
    return SubscriptionResponse.from(
      await this.subscriptionsService.create(request),
    );
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Change a subscription",
    description: "Only the fields sent change. Also charges anything now due.",
  })
  @ApiOkResponse({ type: SubscriptionResponse })
  @ApiBadRequestResponse({
    description: "Invalid id or body",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "Subscription not found",
    type: ErrorResponse,
  })
  async update(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
    @Body() request: UpdateSubscriptionRequest,
  ): Promise<SubscriptionResponse> {
    return SubscriptionResponse.from(
      await this.subscriptionsService.update(id, request),
    );
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Delete a subscription",
    description: "Its expenses are kept.",
  })
  @ApiNoContentResponse({ description: "Deleted" })
  @ApiBadRequestResponse({ description: "Invalid id", type: ErrorResponse })
  @ApiNotFoundResponse({
    description: "Subscription not found",
    type: ErrorResponse,
  })
  async delete(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.subscriptionsService.delete(id);
  }
}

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
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import type { Types } from "mongoose";

import { ErrorResponse } from "@/lib/responses/error.response.js";
import { CreateSubscriptionRequest } from "@/modules/subscriptions/requests/create-subscription.request.js";
import { UpdateSubscriptionRequest } from "@/modules/subscriptions/requests/update-subscription.request.js";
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

  @Patch(":id")
  @ApiOperation({
    summary: "Change a subscription",
    description: "Only the fields sent change.",
  })
  @ApiParam({ name: "id", description: "The subscription's id." })
  @ApiOkResponse({
    description: "The changed subscription.",
    type: SubscriptionResponse,
  })
  @ApiBadRequestResponse({
    description: "The id or a field is invalid.",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "No subscription has this id.",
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
  @ApiOperation({ summary: "Delete a subscription" })
  @ApiParam({ name: "id", description: "The subscription's id." })
  @ApiNoContentResponse({ description: "The subscription was deleted." })
  @ApiBadRequestResponse({
    description: "The id is invalid.",
    type: ErrorResponse,
  })
  @ApiNotFoundResponse({
    description: "No subscription has this id.",
    type: ErrorResponse,
  })
  async delete(
    @Param("id", ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.subscriptionsService.delete(id);
  }
}

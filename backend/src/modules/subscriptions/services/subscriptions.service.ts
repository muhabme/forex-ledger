import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model, Types } from "mongoose";
import mongoose from "mongoose";

import { toUtcDay } from "@/lib/helpers/utc-day.js";
import type { CreateSubscriptionRequest } from "@/modules/subscriptions/requests/create-subscription.request.js";
import type { UpdateSubscriptionRequest } from "@/modules/subscriptions/requests/update-subscription.request.js";
import type { SubscriptionDocument } from "@/modules/subscriptions/schemas/subscription.schema.js";
import { Subscription } from "@/modules/subscriptions/schemas/subscription.schema.js";

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
  ) {}

  async create(
    request: CreateSubscriptionRequest,
  ): Promise<SubscriptionDocument> {
    return this.subscriptionModel.create({
      name: request.name,
      price: request.price,
      currency: request.currency,
      billingCycle: request.billingCycle,
      nextBillingDate: toUtcDay(request.nextBillingDate),
      category: new mongoose.Types.ObjectId(request.categoryId),
    });
  }

  // The next one due first
  async findAll(): Promise<SubscriptionDocument[]> {
    return this.subscriptionModel.find().sort({ nextBillingDate: 1, name: 1 });
  }

  async update(
    id: Types.ObjectId,
    request: UpdateSubscriptionRequest,
  ): Promise<SubscriptionDocument> {
    const subscription = await this.subscriptionModel.findById(id);

    if (subscription === null) {
      throw new NotFoundException("Subscription not found.");
    }

    if (request.name !== undefined) {
      subscription.name = request.name;
    }

    if (request.price !== undefined) {
      subscription.price = request.price;
    }

    if (request.currency !== undefined) {
      subscription.currency = request.currency;
    }

    if (request.billingCycle !== undefined) {
      subscription.billingCycle = request.billingCycle;
    }

    if (request.nextBillingDate !== undefined) {
      subscription.nextBillingDate = toUtcDay(request.nextBillingDate);
    }

    if (request.categoryId !== undefined) {
      subscription.category = new mongoose.Types.ObjectId(request.categoryId);
    }

    return subscription.save();
  }

  async delete(id: Types.ObjectId): Promise<void> {
    const deleted = await this.subscriptionModel.findByIdAndDelete(id);

    if (deleted === null) {
      throw new NotFoundException("Subscription not found.");
    }
  }
}

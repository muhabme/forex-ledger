import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { plainToInstance } from "class-transformer";
import type { Model, Types } from "mongoose";
import mongoose from "mongoose";

import { isDuplicateKeyError } from "@/lib/helpers/is-duplicate-key-error.js";
import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";
import { nextBillingDate } from "@/modules/subscriptions/helpers/next-billing-date.js";
import type { CreateSubscriptionRequest } from "@/modules/subscriptions/requests/create-subscription.request.js";
import type { UpdateSubscriptionRequest } from "@/modules/subscriptions/requests/update-subscription.request.js";
import type { SubscriptionDocument } from "@/modules/subscriptions/schemas/subscription.schema.js";
import { Subscription } from "@/modules/subscriptions/schemas/subscription.schema.js";

// Midnight UTC at the start of today
function today(): Date {
  return toUtcDay(fromUtcDay(new Date()));
}

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
    private readonly expensesService: ExpensesService,
    private readonly settingsService: SettingsService,
  ) {}

  async create(
    request: CreateSubscriptionRequest,
  ): Promise<SubscriptionDocument> {
    const nextBillingDate = toUtcDay(request.nextBillingDate);
    const subscription = await this.subscriptionModel.create({
      name: request.name,
      price: request.price,
      currency: request.currency,
      billingCycle: request.billingCycle,
      nextBillingDate,
      anchorDay: nextBillingDate.getUTCDate(),
      category: new mongoose.Types.ObjectId(request.categoryId),
    });

    return this.chargeDue(subscription);
  }

  // The next one due first
  async findAll(): Promise<SubscriptionDocument[]> {
    return this.subscriptionModel.find().sort({ nextBillingDate: 1, name: 1 });
  }

  async findById(id: Types.ObjectId): Promise<SubscriptionDocument> {
    const subscription = await this.subscriptionModel.findById(id);

    if (subscription === null) {
      throw new NotFoundException("Subscription not found.");
    }

    return subscription;
  }

  // A new cycle or date starts a new anchor day. The same values sent again
  // keep it, so a charge moved to a short month's end stays on the 31st
  async update(
    id: Types.ObjectId,
    request: UpdateSubscriptionRequest,
  ): Promise<SubscriptionDocument> {
    const subscription = await this.findById(id);

    if (request.name !== undefined) {
      subscription.name = request.name;
    }

    if (request.price !== undefined) {
      subscription.price = request.price;
    }

    if (request.currency !== undefined) {
      subscription.currency = request.currency;
    }

    if (
      request.billingCycle !== undefined &&
      request.billingCycle !== subscription.billingCycle
    ) {
      subscription.billingCycle = request.billingCycle;
      subscription.anchorDay = subscription.nextBillingDate.getUTCDate();
    }

    if (
      request.nextBillingDate !== undefined &&
      request.nextBillingDate !== fromUtcDay(subscription.nextBillingDate)
    ) {
      subscription.nextBillingDate = toUtcDay(request.nextBillingDate);
      subscription.anchorDay = subscription.nextBillingDate.getUTCDate();
    }

    if (request.categoryId !== undefined) {
      subscription.category = new mongoose.Types.ObjectId(request.categoryId);
    }

    return this.chargeDue(await subscription.save());
  }

  async delete(id: Types.ObjectId): Promise<void> {
    const deleted = await this.subscriptionModel.findByIdAndDelete(id);

    if (deleted === null) {
      throw new NotFoundException("Subscription not found.");
    }
  }

  // Oldest due first. A subscription that can't be charged doesn't stop the rest
  async chargeAllDue(): Promise<void> {
    const due = await this.subscriptionModel
      .find({ nextBillingDate: { $lte: today() } })
      .sort({ nextBillingDate: 1 });

    for (const subscription of due) {
      await this.chargeDue(subscription);
    }
  }

  // Records every charge up to today as an expense, oldest first, moving
  // nextBillingDate past each one. A deleted charge is never made again because
  // the date has already moved on. A charge that fails stays due for next time
  private async chargeDue(
    subscription: SubscriptionDocument,
  ): Promise<SubscriptionDocument> {
    const { homeCurrency } = await this.settingsService.find();

    // Charges wait until there is a home currency to convert them to
    if (homeCurrency === undefined) {
      return subscription;
    }

    while (subscription.nextBillingDate <= today()) {
      try {
        await this.expensesService.create(
          plainToInstance(CreateExpenseRequest, {
            amount: subscription.price,
            currency: subscription.currency,
            date: fromUtcDay(subscription.nextBillingDate),
            categoryId: String(subscription.category),
            description: subscription.name,
          }),
          subscription._id,
        );
      } catch (error) {
        // Another run already charged this day
        if (!isDuplicateKeyError(error)) {
          this.logger.warn(
            `Subscription ${subscription.id}: ${error instanceof Error ? error.message : String(error)}`,
          );

          return subscription;
        }
      }

      subscription.nextBillingDate = nextBillingDate(
        subscription.nextBillingDate,
        subscription.billingCycle,
        subscription.anchorDay,
      );
      await subscription.save();
    }

    return subscription;
  }
}

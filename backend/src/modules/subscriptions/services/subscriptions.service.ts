import { HttpException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model, Types } from "mongoose";
import mongoose from "mongoose";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { convert } from "@/lib/money/convert.js";
import type { ExchangeRate } from "@/modules/rates/services/rates.service.js";
import { RatesService } from "@/modules/rates/services/rates.service.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";
import type { CreateSubscriptionRequest } from "@/modules/subscriptions/requests/create-subscription.request.js";
import type { SubscriptionDocument } from "@/modules/subscriptions/schemas/subscription.schema.js";
import { Subscription } from "@/modules/subscriptions/schemas/subscription.schema.js";

export interface Estimate {
  homeCurrency: string;
  amount: number;
  provisional: boolean;
}

function today(): Date {
  return toUtcDay(fromUtcDay(new Date()));
}

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
    private readonly ratesService: RatesService,
    private readonly settingsService: SettingsService,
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

  async findAll(): Promise<SubscriptionDocument[]> {
    return this.subscriptionModel.find().sort({ nextBillingDate: 1, name: 1 });
  }

  // One rate per currency: today's, or the last saved one while Frankfurter is
  // down
  async estimateNextCharges(
    subscriptions: SubscriptionDocument[],
  ): Promise<(Estimate | null)[]> {
    const { homeCurrency } = await this.settingsService.find();

    if (homeCurrency === undefined) {
      return subscriptions.map(() => null);
    }

    const rates = new Map<string, ExchangeRate | null>();

    for (const { currency } of subscriptions) {
      if (!rates.has(currency)) {
        rates.set(currency, await this.latestRate(currency, homeCurrency));
      }
    }

    return subscriptions.map(({ price, currency }) => {
      const rate = rates.get(currency);

      if (rate === undefined || rate === null) {
        return null;
      }

      try {
        return {
          homeCurrency,
          amount: convert(price, currency, homeCurrency, rate.rate),
          provisional: rate.isProvisional,
        };
      } catch (error) {
        if (error instanceof RangeError) {
          return null;
        }

        throw error;
      }
    });
  }

  private async latestRate(
    currency: string,
    homeCurrency: string,
  ): Promise<ExchangeRate | null> {
    try {
      return await this.ratesService.getRate(
        currency,
        homeCurrency,
        fromUtcDay(today()),
      );
    } catch (error) {
      // No rate at all, or Frankfurter down with nothing saved
      if (error instanceof HttpException) {
        return null;
      }

      throw error;
    }
  }

  async findById(id: Types.ObjectId): Promise<SubscriptionDocument> {
    const subscription = await this.subscriptionModel.findById(id);

    if (subscription === null) {
      throw new NotFoundException("Subscription not found.");
    }

    return subscription;
  }
}

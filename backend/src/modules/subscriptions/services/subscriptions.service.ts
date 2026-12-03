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
import type { UpdateSubscriptionRequest } from "@/modules/subscriptions/requests/update-subscription.request.js";
import type { SubscriptionDocument } from "@/modules/subscriptions/schemas/subscription.schema.js";
import { Subscription } from "@/modules/subscriptions/schemas/subscription.schema.js";

export interface Estimate {
  homeCurrency: string;
  amount: number;
  provisional: boolean;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

function today(): Date {
  return toUtcDay(fromUtcDay(new Date()));
}

@Injectable()
export class SubscriptionsService {
  private readonly todaysRates = new Map<
    string,
    { day: string; expiresAt: number; rate: ExchangeRate | null }
  >();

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

  // One rate per currency, all looked up at once: today's, or the last saved
  // one while Frankfurter is down
  async estimateNextCharges(
    subscriptions: SubscriptionDocument[],
  ): Promise<(Estimate | null)[]> {
    const { homeCurrency } = await this.settingsService.find();

    if (homeCurrency === undefined) {
      return subscriptions.map(() => null);
    }

    const currencies = [
      ...new Set(subscriptions.map(({ currency }) => currency)),
    ];
    const rates = new Map(
      await Promise.all(
        currencies.map(
          async (currency) =>
            [currency, await this.latestRate(currency, homeCurrency)] as const,
        ),
      ),
    );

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
    const day = fromUtcDay(today());
    const key = `${currency}/${homeCurrency}`;
    const kept = this.todaysRates.get(key);

    if (kept !== undefined && kept.day === day && kept.expiresAt > Date.now()) {
      return kept.rate;
    }

    let rate: ExchangeRate | null;

    try {
      rate = await this.ratesService.getRate(currency, homeCurrency, day);
    } catch (error) {
      // No rate at all, or Frankfurter down with nothing saved
      if (!(error instanceof HttpException)) {
        throw error;
      }

      rate = null;
    }

    // A missing or stand-in rate is tried again soon, so the estimates come
    // back shortly after Frankfurter does
    const keepFor = rate === null || rate.isProvisional ? MINUTE_MS : HOUR_MS;

    this.todaysRates.set(key, { day, expiresAt: Date.now() + keepFor, rate });

    return rate;
  }

  async findById(id: Types.ObjectId): Promise<SubscriptionDocument> {
    const subscription = await this.subscriptionModel.findById(id);

    if (subscription === null) {
      throw new NotFoundException("Subscription not found.");
    }

    return subscription;
  }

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

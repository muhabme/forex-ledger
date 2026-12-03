import {
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { plainToInstance } from "class-transformer";
import type { Model, Types } from "mongoose";
import mongoose from "mongoose";

import { isDuplicateKeyError } from "@/lib/helpers/is-duplicate-key-error.js";
import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { convert } from "@/lib/money/convert.js";
import { CreateExpenseRequest } from "@/modules/expenses/requests/create-expense.request.js";
import { ExpensesService } from "@/modules/expenses/services/expenses.service.js";
import type { ExchangeRate } from "@/modules/rates/services/rates.service.js";
import {
  RATE_LOOKUPS_AT_ONCE,
  RatesService,
} from "@/modules/rates/services/rates.service.js";
import { SettingsService } from "@/modules/settings/services/settings.service.js";
import { nextBillingDate } from "@/modules/subscriptions/helpers/next-billing-date.js";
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
  private readonly logger = new Logger(SubscriptionsService.name);
  private readonly todaysRates = new Map<
    string,
    { day: string; expiresAt: number; rate: ExchangeRate | null }
  >();

  constructor(
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
    private readonly expensesService: ExpensesService,
    private readonly ratesService: RatesService,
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

  // Only a changed cycle or date resets the anchor day, since the edit form
  // sends every field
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

  // Oldest first, one failing doesn't stop the rest
  async chargeAllDue(): Promise<void> {
    const due = await this.subscriptionModel
      .find({ nextBillingDate: { $lte: today() } })
      .sort({ nextBillingDate: 1 });

    for (const subscription of due) {
      try {
        await this.chargeDue(subscription);
      } catch (error) {
        this.logger.warn(
          `Subscription ${subscription.id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  // Charges what is due up to today, oldest first, until a charge has to wait
  private async chargeDue(
    subscription: SubscriptionDocument,
  ): Promise<SubscriptionDocument> {
    const { homeCurrency } = await this.settingsService.find();

    if (homeCurrency === undefined) {
      return subscription;
    }

    await this.lookUpDueRates(subscription, homeCurrency);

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

          // Skipped when there is no rate at all or the price is too large to
          // convert. Anything else, like Frankfurter being down, waits for the
          // next run
          if (!(error instanceof UnprocessableEntityException)) {
            return subscription;
          }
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

  // A few at a time, so the charges read saved rates instead of waiting on
  // Frankfurter one by one
  private async lookUpDueRates(
    subscription: SubscriptionDocument,
    homeCurrency: string,
  ): Promise<void> {
    const days = [];

    for (
      let day = subscription.nextBillingDate;
      day <= today();
      day = nextBillingDate(
        day,
        subscription.billingCycle,
        subscription.anchorDay,
      )
    ) {
      days.push(fromUtcDay(day));
    }

    for (let start = 0; start < days.length; start += RATE_LOOKUPS_AT_ONCE) {
      const results = await Promise.allSettled(
        days
          .slice(start, start + RATE_LOOKUPS_AT_ONCE)
          .map((day) =>
            this.ratesService.getRate(subscription.currency, homeCurrency, day),
          ),
      );
      const isFrankfurterDown = results.some((result) =>
        result.status === "rejected"
          ? result.reason instanceof ServiceUnavailableException
          : result.value.isProvisional,
      );

      // The charges stop or fall back on their own, no need to wait for more
      if (isFrankfurterDown) {
        return;
      }
    }
  }
}

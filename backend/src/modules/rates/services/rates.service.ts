import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { Rate } from "@/modules/rates/schemas/rate.schema.js";

// Enough to be quick on a long history without flooding Frankfurter
export const RATE_LOOKUPS_AT_ONCE = 10;

export interface ExchangeRate {
  rate: string;
  date: string;
  isProvisional: boolean;
}

@Injectable()
export class RatesService implements OnApplicationBootstrap {
  constructor(
    private readonly frankfurterClient: FrankfurterClient,
    @InjectModel(Rate.name) private readonly rateModel: Model<Rate>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Wait for the unique index
    await this.rateModel.init();
  }

  // Saved rate, then Frankfurter, then the last saved rate as a provisional one
  async getRate(from: string, to: string, date: string): Promise<ExchangeRate> {
    if (from === to) {
      return { rate: "1", date, isProvisional: false };
    }

    const saved = await this.rateModel.findOne({
      base: from,
      quote: to,
      date: toUtcDay(date),
    });

    if (saved !== null) {
      return {
        rate: saved.rate,
        date: fromUtcDay(saved.rateDate),
        isProvisional: false,
      };
    }

    let fetched;

    try {
      fetched = await this.frankfurterClient.fetchRate(from, to, date);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        return this.lastSavedRate(from, to, date, error);
      }

      throw error;
    }

    // Today's rate can still change later today, past days are final
    const isFinal = date < fromUtcDay(new Date());

    if (isFinal) {
      // Upsert so two requests saving the same rate at once don't collide
      await this.rateModel.updateOne(
        { base: from, quote: to, date: toUtcDay(date) },
        {
          $setOnInsert: {
            rate: fetched.rate,
            rateDate: toUtcDay(fetched.date),
          },
        },
        { upsert: true },
      );
    }

    return { ...fetched, isProvisional: false };
  }

  private async lastSavedRate(
    from: string,
    to: string,
    date: string,
    unavailable: ServiceUnavailableException,
  ): Promise<ExchangeRate> {
    const last = await this.rateModel
      .findOne({ base: from, quote: to, date: { $lte: toUtcDay(date) } })
      .sort({ date: -1 });

    if (last === null) {
      throw unavailable;
    }

    return {
      rate: last.rate,
      date: fromUtcDay(last.rateDate),
      isProvisional: true,
    };
  }
}

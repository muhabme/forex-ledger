import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { Rate } from "@/modules/rates/schemas/rate.schema.js";

export interface ExchangeRate {
  /** Units of the quote currency per one unit of the base, as published, e.g. "53.1234". */
  rate: string;
  /** The day the rate is from. */
  date: string;
  /** True when Frankfurter could not be reached and an earlier saved rate stands in. */
  isProvisional: boolean;
}

@Injectable()
export class RatesService implements OnApplicationBootstrap {
  constructor(
    private readonly frankfurterClient: FrankfurterClient,
    @InjectModel(Rate.name) private readonly rateModel: Model<Rate>,
  ) {}

  // Waits for the unique (base, quote, date) index, which keeps one rate per pair and day.
  async onApplicationBootstrap(): Promise<void> {
    await this.rateModel.init();
  }

  /**
   * How many units of `to` one unit of `from` was worth on `date` (YYYY-MM-DD).
   * Saved rates are used first; Frankfurter is only asked for ones not saved yet.
   * If Frankfurter cannot be reached, the last saved rate on or before `date`
   * stands in, marked provisional.
   */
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

    // Today's rate may still be published or revised later today; past days are final.
    const isFinal = date < fromUtcDay(new Date());

    if (isFinal) {
      // An upsert, so two requests saving the same rate at once do not collide.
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

  // The fallback is not saved: it is not the rate of `date`, and the real one
  // replaces it once Frankfurter answers again.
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

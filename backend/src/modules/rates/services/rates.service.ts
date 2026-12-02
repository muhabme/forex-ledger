import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { Rate } from "@/modules/rates/schemas/rate.schema.js";

export interface ExchangeRate {
  // Units of the quote currency per one unit of the base, as published
  rate: string;
  // Can be earlier than the requested day, for weekends and holidays
  date: string;
  // Frankfurter was unreachable and an earlier saved rate stands in
  isProvisional: boolean;
}

@Injectable()
export class RatesService implements OnApplicationBootstrap {
  constructor(
    private readonly frankfurterClient: FrankfurterClient,
    @InjectModel(Rate.name) private readonly rateModel: Model<Rate>,
  ) {}

  // Wait for the unique (base, quote, date) index
  async onApplicationBootstrap(): Promise<void> {
    await this.rateModel.init();
  }

  // Saved rates first, then Frankfurter. If Frankfurter is unreachable, the last
  // saved rate on or before the date stands in, marked provisional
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

  // Not saved, since it isn't the rate of that day and gets replaced later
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

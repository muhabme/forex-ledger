import type { OnApplicationBootstrap } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import type { FetchedRate } from "@/modules/rates/clients/frankfurter.client.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { Rate } from "@/modules/rates/schemas/rate.schema.js";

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
   */
  async getRate(from: string, to: string, date: string): Promise<FetchedRate> {
    if (from === to) {
      return { rate: "1", date };
    }

    const saved = await this.rateModel.findOne({
      base: from,
      quote: to,
      date: toUtcDay(date),
    });

    if (saved !== null) {
      return { rate: saved.rate, date: fromUtcDay(saved.rateDate) };
    }

    const fetched = await this.frankfurterClient.fetchRate(from, to, date);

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

    return fetched;
  }
}

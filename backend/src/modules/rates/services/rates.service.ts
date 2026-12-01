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

  async onApplicationBootstrap(): Promise<void> {
    // Wait for the unique index
    await this.rateModel.init();
  }

  // Saved rate first, Frankfurter only for ones not saved yet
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

    return fetched;
  }
}

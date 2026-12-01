import { Injectable } from "@nestjs/common";

import type { FetchedRate } from "@/modules/rates/clients/frankfurter.client.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";

@Injectable()
export class RatesService {
  constructor(private readonly frankfurterClient: FrankfurterClient) {}

  /** How many units of `to` one unit of `from` was worth on `date` (YYYY-MM-DD). */
  async getRate(from: string, to: string, date: string): Promise<FetchedRate> {
    if (from === to) {
      return { rate: "1", date };
    }

    return this.frankfurterClient.fetchRate(from, to, date);
  }
}

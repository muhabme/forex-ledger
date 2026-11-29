import { Injectable } from "@nestjs/common";

import { CURRENCIES } from "@/modules/currencies/data/currencies.generated.js";
import type { Currency } from "@/modules/currencies/data/currency.js";

@Injectable()
export class CurrenciesService {
  findAll(): readonly Currency[] {
    return CURRENCIES;
  }
}

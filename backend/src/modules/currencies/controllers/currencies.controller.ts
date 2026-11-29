import { Controller, Get } from "@nestjs/common";

import { CurrencyResponse } from "@/modules/currencies/responses/currency.response.js";
import { CurrenciesService } from "@/modules/currencies/services/currencies.service.js";

@Controller("currencies")
export class CurrenciesController {
  constructor(private readonly currenciesService: CurrenciesService) {}

  @Get()
  findAll(): CurrencyResponse[] {
    return this.currenciesService
      .findAll()
      .map((currency) => CurrencyResponse.from(currency));
  }
}

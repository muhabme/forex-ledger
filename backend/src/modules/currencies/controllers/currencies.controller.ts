import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { CurrencyResponse } from "@/modules/currencies/responses/currency.response.js";
import { CurrenciesService } from "@/modules/currencies/services/currencies.service.js";

@ApiTags("Currencies")
@Controller("currencies")
export class CurrenciesController {
  constructor(private readonly currenciesService: CurrenciesService) {}

  @Get()
  @ApiOperation({
    summary: "List the supported currencies",
    description:
      "Every fiat currency Frankfurter has exchange rates for, with its ISO 4217 minor units, sorted by code. Only these codes are accepted wherever the API takes a currency.",
  })
  @ApiOkResponse({
    description: "The supported currencies.",
    type: [CurrencyResponse],
  })
  findAll(): CurrencyResponse[] {
    return this.currenciesService
      .findAll()
      .map((currency) => CurrencyResponse.from(currency));
  }
}

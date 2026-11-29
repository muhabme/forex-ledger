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
      "ISO 4217 currencies Frankfurter has rates for, sorted by code.",
  })
  @ApiOkResponse({ type: [CurrencyResponse] })
  findAll(): CurrencyResponse[] {
    return this.currenciesService
      .findAll()
      .map((currency) => CurrencyResponse.from(currency));
  }
}

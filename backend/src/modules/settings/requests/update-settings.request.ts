import { ApiProperty } from "@nestjs/swagger";

import { IsSupportedCurrency } from "@/lib/rules/is-supported-currency.rule.js";

export class UpdateSettingsRequest {
  @ApiProperty({
    description:
      "The currency every amount is converted to. A code from GET /api/currencies.",
    example: "EUR",
  })
  @IsSupportedCurrency()
  homeCurrency!: string;
}

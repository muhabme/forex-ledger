import { ApiProperty } from "@nestjs/swagger";

import { IsSupportedCurrency } from "@/lib/rules/is-supported-currency.rule.js";

export class UpdateSettingsRequest {
  @ApiProperty({
    description: "A code from GET /api/currencies.",
    example: "EUR",
  })
  @IsSupportedCurrency()
  homeCurrency!: string;
}

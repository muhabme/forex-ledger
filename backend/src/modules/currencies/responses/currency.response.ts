import { Expose } from "class-transformer";

import { BaseResponse } from "../../../lib/responses/base.response.js";

export class CurrencyResponse extends BaseResponse {
  @Expose()
  code!: string;

  @Expose()
  name!: string;

  // Digits after the decimal point
  @Expose()
  decimals!: number;
}

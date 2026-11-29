import { Expose } from "class-transformer";

import { BaseResponse } from "../../../lib/responses/base.response.js";

export class CurrencyResponse extends BaseResponse {
  @Expose()
  code!: string;

  @Expose()
  name!: string;

  /** Digits after the decimal point; amounts are sent as integers in these minor units. */
  @Expose()
  decimals!: number;
}

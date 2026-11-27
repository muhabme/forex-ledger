export interface Currency {
  // ISO 4217 code, like "EUR"
  code: string;
  name: string;
  // Digits after the decimal point (JPY 0, EUR 2, KWD 3)
  decimals: number;
}

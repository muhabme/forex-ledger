export interface Currency {
  code: string;
  name: string;
  // Digits after the decimal point (JPY 0, EUR 2, KWD 3)
  decimals: number;
}

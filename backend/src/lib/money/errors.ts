export class UnsupportedCurrencyError extends Error {
  constructor(code: string) {
    super(`Unsupported currency: "${code}"`);
    this.name = "UnsupportedCurrencyError";
  }
}

export class InvalidRateError extends Error {
  constructor(rate: string) {
    super(`Invalid exchange rate: "${rate}"`);
    this.name = "InvalidRateError";
  }
}

export class InvalidAmountError extends Error {
  constructor(amount: number) {
    super(`Invalid amount: ${String(amount)}`);
    this.name = "InvalidAmountError";
  }
}

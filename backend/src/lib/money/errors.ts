export class UnsupportedCurrencyError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(`Unsupported currency: "${code}"`);
    this.name = "UnsupportedCurrencyError";
    this.code = code;
  }
}

export class InvalidRateError extends Error {
  constructor(rate: string) {
    super(
      `Invalid exchange rate: "${rate}" (expected a positive decimal such as "1.0856")`,
    );
    this.name = "InvalidRateError";
  }
}

export class InvalidAmountError extends Error {
  constructor(amount: number) {
    super(
      `Invalid amount: ${String(amount)} (expected a whole number of minor units)`,
    );
    this.name = "InvalidAmountError";
  }
}

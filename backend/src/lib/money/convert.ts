import { getCurrency } from "./currencies.js";
import { InvalidAmountError, InvalidRateError } from "./errors.js";

const DECIMAL_PATTERN = /^(\d+)(?:\.(\d+))?$/;

// Amounts are in minor units, and the rate is units of `to` per one unit of `from`
export function convert(
  amount: number,
  from: string,
  to: string,
  rate: string,
): number {
  if (!Number.isSafeInteger(amount)) {
    throw new InvalidAmountError(amount);
  }

  const { numerator: rateNumerator, denominator: rateDenominator } =
    parseRate(rate);
  const fromDecimals = BigInt(getCurrency(from).decimals);
  const toDecimals = BigInt(getCurrency(to).decimals);

  // amount / 10^fromDecimals major units × rate = result / 10^toDecimals,
  // rearranged so the only division is the final rounding
  const numerator = BigInt(amount) * rateNumerator * 10n ** toDecimals;
  const denominator = rateDenominator * 10n ** fromDecimals;
  const result = Number(divideRoundingHalfAwayFromZero(numerator, denominator));

  if (!Number.isSafeInteger(result)) {
    throw new RangeError(
      `Converted amount is too large to store exactly: ${String(result)}`,
    );
  }

  return result;
}

// "1.0856" -> 10856 / 10000, read from the string so no precision is lost
function parseRate(rate: string): { numerator: bigint; denominator: bigint } {
  const match = DECIMAL_PATTERN.exec(rate);

  if (match === null) {
    throw new InvalidRateError(rate);
  }

  const [, whole = "", fraction = ""] = match;
  const numerator = BigInt(whole + fraction);

  if (numerator === 0n) {
    throw new InvalidRateError(rate);
  }

  return { numerator, denominator: 10n ** BigInt(fraction.length) };
}

// BigInt division cuts toward zero, so when the remainder is at least half the
// denominator the result moves one step away from zero
function divideRoundingHalfAwayFromZero(
  numerator: bigint,
  denominator: bigint,
): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const absoluteRemainder = remainder < 0n ? -remainder : remainder;

  if (absoluteRemainder * 2n < denominator) {
    return quotient;
  }

  return numerator < 0n ? quotient - 1n : quotient + 1n;
}

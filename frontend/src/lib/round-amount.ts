// A positive amount as typed: digits with an optional decimal point, e.g. "12", "12.", ".5".
const AMOUNT_PATTERN = /^(\d*)(?:\.(\d*))?$/;

/**
 * Checks a keystroke's result before the amount field accepts it. Returns the
 * text to show (a comma becomes a decimal point, for keyboards that type
 * "12,5"), or null when it cannot be the start of an amount, e.g. "12a" or "-".
 */
export function parseAmountInput(text: string): string | null {
  const normalised = text.replace(",", ".");

  return AMOUNT_PATTERN.test(normalised) ? normalised : null;
}

/**
 * Rounds a typed amount to the currency's decimals, half away from zero:
 * "12.345" with 2 decimals becomes "12.35", "12.5" with 0 becomes "13".
 *
 * Works on the text itself, never on a float, so "1.005" rounds to "1.01"
 * (as a float it would be 1.00499999… and round down). Text that is not an
 * amount is returned unchanged.
 */
export function roundAmount(input: string, decimals: number): string {
  const match = AMOUNT_PATTERN.exec(input.trim());

  if (match === null) {
    return input;
  }

  const [, whole = "", fraction = ""] = match;

  if (whole === "" && fraction === "") {
    return "";
  }

  // The kept digits as one integer, e.g. "12.345" with 2 decimals → 1234.
  let units = BigInt(
    (whole === "" ? "0" : whole) +
      fraction.slice(0, decimals).padEnd(decimals, "0"),
  );

  // The first dropped digit decides: 5 or more rounds up.
  if ((fraction[decimals] ?? "0") >= "5") {
    units += 1n;
  }

  if (decimals === 0) {
    return units.toString();
  }

  const digits = units.toString().padStart(decimals + 1, "0");

  return `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}

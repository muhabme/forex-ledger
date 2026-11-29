// "12", "12." or ".5"
const AMOUNT_PATTERN = /^(\d*)(?:\.(\d*))?$/;

// null for anything that can't start an amount. A comma is a decimal point, or
// a thousands separator without decimals
export function parseAmountInput(
  text: string,
  decimals: number,
): string | null {
  const normalised =
    decimals === 0 ? text.replaceAll(",", "") : text.replace(",", ".");

  return AMOUNT_PATTERN.test(normalised) ? normalised : null;
}

// Rounds half away from zero on the text, since floats get "1.005" wrong,
// and returns anything that isn't an amount unchanged
export function roundAmount(input: string, decimals: number): string {
  const match = AMOUNT_PATTERN.exec(input.trim());

  if (match === null) {
    return input;
  }

  const [, whole = "", fraction = ""] = match;

  if (whole === "" && fraction === "") {
    return "";
  }

  // The kept digits as one integer, so "12.345" with 2 decimals is 1234
  let units = BigInt(
    (whole === "" ? "0" : whole) +
      fraction.slice(0, decimals).padEnd(decimals, "0"),
  );

  if ((fraction[decimals] ?? "0") >= "5") {
    units += 1n;
  }

  if (decimals === 0) {
    return units.toString();
  }

  const digits = units.toString().padStart(decimals + 1, "0");

  return `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}

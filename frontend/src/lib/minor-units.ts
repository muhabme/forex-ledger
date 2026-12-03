import { roundAmount } from "@/lib/round-amount.ts";

// A typed amount in the currency's minor units, as the API stores it, so
// "12.5" EUR is 1250 and "980" JPY is 980. Blank text is 0
export function toMinorUnits(amount: string, decimals: number): number {
  return Number(roundAmount(amount, decimals).replace(".", ""));
}

// The API's minor units as the amount field shows them, so 1250 EUR is "12.50"
export function fromMinorUnits(amount: number, decimals: number): string {
  if (decimals === 0) {
    return String(amount);
  }

  const digits = String(amount).padStart(decimals + 1, "0");

  return `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}

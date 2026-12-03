import { roundAmount } from "@/lib/round-amount.ts";

// A typed amount in the currency's minor units, as the API stores it, so
// "12.5" EUR is 1250 and "980" JPY is 980. Blank text is 0
export function toMinorUnits(amount: string, decimals: number): number {
  return Number(roundAmount(amount, decimals).replace(".", ""));
}

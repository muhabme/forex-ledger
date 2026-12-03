import { roundAmount } from "@/lib/round-amount.ts";

// "12.5" EUR -> 1250, "980" JPY -> 980, blank -> 0
export function toMinorUnits(amount: string, decimals: number): number {
  return Number(roundAmount(amount, decimals).replace(".", ""));
}

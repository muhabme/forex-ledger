import { roundAmount } from "@/lib/round-amount.ts";

// "12.5" EUR -> 1250, "980" JPY -> 980, blank -> 0
export function toMinorUnits(amount: string, decimals: number): number {
  return Number(roundAmount(amount, decimals).replace(".", ""));
}

export function fromMinorUnits(amount: number, decimals: number): string {
  if (decimals === 0) {
    return String(amount);
  }

  const digits = String(amount).padStart(decimals + 1, "0");

  return `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}

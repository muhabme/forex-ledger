import type { Currency } from "@/api/services/currencies.service.ts";

// 1250 EUR -> 12.50 with the euro sign, 980 JPY -> 980 with the yen sign
export function formatMoney(
  amount: number,
  currency: Pick<Currency, "code" | "decimals">,
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.code,
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(amount / 10 ** currency.decimals);
}

// The fallback shouldn't be needed, every currency the API uses is in the list
export function findCurrency(
  currencies: Currency[],
  code: string,
): Pick<Currency, "code" | "decimals"> {
  return (
    currencies.find((currency) => currency.code === code) ?? {
      code,
      decimals: 2,
    }
  );
}

export function formatCount(count: number, noun: string): string {
  return `${String(count)} ${noun}${count === 1 ? "" : "s"}`;
}

// "2026-11-20" -> "Nov 20"
export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

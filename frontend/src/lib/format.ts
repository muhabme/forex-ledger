import type { Currency } from "@/network/services/currencies.service.ts";

// An amount in minor units with the currency's own decimals, so 1250 EUR is
// "€12.50" and 980 JPY is "¥980"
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

// Every currency the API returns is in the list, so 2 decimals is only a
// fallback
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

// 1 and "expense" -> "1 expense", 3 -> "3 expenses"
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

// "2026-11-20" -> "Nov 20, 2026"
export function formatDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

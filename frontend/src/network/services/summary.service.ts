import { apiClient } from "@/network/client/api-client.ts";

// Amounts are in the home currency's minor units
interface Total {
  name: string;
  total: number;
  count: number;
}

export interface CategoryTotal extends Total {
  categoryId: string;
}

export interface SubscriptionTotal extends Total {
  subscriptionId: string;
}

export interface Summary {
  month: string;
  homeCurrency: string;
  // Categories and subscriptions together
  total: number;
  // Some expense uses a provisional rate, so the totals can still change
  provisional: boolean;
  // Expenses entered by hand, largest first
  categories: CategoryTotal[];
  subscriptions: { total: number; items: SubscriptionTotal[] };
}

// A month's totals (YYYY-MM)
export async function fetchSummary(month: string): Promise<Summary> {
  return (await apiClient.get(`/summary?month=${month}`)) as Summary;
}

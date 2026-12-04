import { apiClient } from "@/api/client/api-client.ts";

// Minor units, home currency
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
  total: number;
  provisional: boolean;
  categories: CategoryTotal[];
  subscriptions: { total: number; items: SubscriptionTotal[] };
}

export async function fetchSummary(month: string): Promise<Summary> {
  return (await apiClient.get(`/summary?month=${month}`)) as Summary;
}

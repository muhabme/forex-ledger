import { apiClient } from "@/api/client/api-client.ts";

export type BillingCycle = "weekly" | "monthly" | "yearly";

export interface CreateSubscriptionRequest {
  name: string;
  // Minor units
  price: number;
  currency: string;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  categoryId: string;
}

export interface Subscription extends CreateSubscriptionRequest {
  id: string;
}

// The next charge at today's rate, only on the list
export interface Estimate {
  homeCurrency: string;
  amount: number;
  provisional: boolean;
}

export interface ListedSubscription extends Subscription {
  estimate: Estimate | null;
}

export async function fetchSubscriptions(): Promise<ListedSubscription[]> {
  return (await apiClient.get("/subscriptions")) as ListedSubscription[];
}

export async function createSubscription(
  request: CreateSubscriptionRequest,
): Promise<Subscription> {
  return (await apiClient.post("/subscriptions", request)) as Subscription;
}

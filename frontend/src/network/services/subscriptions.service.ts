import { apiClient } from "@/network/client/api-client.ts";

export type BillingCycle = "weekly" | "monthly" | "yearly";

export interface CreateSubscriptionRequest {
  name: string;
  // In the currency's minor units, so 1599 is EUR 15.99
  price: number;
  currency: string;
  billingCycle: BillingCycle;
  // YYYY-MM-DD. Monthly and yearly charges stay on this day of the month
  nextBillingDate: string;
  categoryId: string;
}

export interface Subscription extends CreateSubscriptionRequest {
  id: string;
}

// Every subscription, the next one due first
export async function fetchSubscriptions(): Promise<Subscription[]> {
  return (await apiClient.get("/subscriptions")) as Subscription[];
}

// Charges due by today are recorded as expenses right away
export async function createSubscription(
  request: CreateSubscriptionRequest,
): Promise<Subscription> {
  return (await apiClient.post("/subscriptions", request)) as Subscription;
}

export async function fetchSubscription(id: string): Promise<Subscription> {
  return (await apiClient.get(
    `/subscriptions/${encodeURIComponent(id)}`,
  )) as Subscription;
}

// Sends every field. Charges that are now due are recorded right away
export async function updateSubscription(
  id: string,
  request: CreateSubscriptionRequest,
): Promise<Subscription> {
  return (await apiClient.patch(
    `/subscriptions/${encodeURIComponent(id)}`,
    request,
  )) as Subscription;
}

// The expenses its charges created are kept
export async function deleteSubscription(id: string): Promise<void> {
  await apiClient.delete(`/subscriptions/${encodeURIComponent(id)}`);
}

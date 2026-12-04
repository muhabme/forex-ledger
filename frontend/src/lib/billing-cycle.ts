import type { BillingCycle } from "@/network/services/subscriptions.service.ts";

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

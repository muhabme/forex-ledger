import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";

// Monthly and yearly charges fall on anchorDay, or on the month's last day
// when it is shorter, so a charge on the 31st goes 31 Jan, 28 Feb, 31 Mar
export function nextBillingDate(
  date: Date,
  billingCycle: BillingCycle,
  anchorDay: number,
): Date {
  if (billingCycle === BillingCycle.WEEKLY) {
    return new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate() + 7,
      ),
    );
  }

  const months = billingCycle === BillingCycle.MONTHLY ? 1 : 12;
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  // Day 0 of the month after is the last day of this one
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  return new Date(Date.UTC(year, month, Math.min(anchorDay, lastDay)));
}

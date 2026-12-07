import { describe, expect, it } from "@jest/globals";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";

import { nextBillingDate } from "./next-billing-date.js";

function nextMonth(day: string, anchorDay: number): string {
  return fromUtcDay(
    nextBillingDate(toUtcDay(day), BillingCycle.MONTHLY, anchorDay),
  );
}

describe("nextBillingDate", () => {
  it.each([
    ["2026-11-15", 15, "2026-12-15"],
    ["2026-12-15", 15, "2027-01-15"],
    ["2027-01-31", 31, "2027-02-28"],
    ["2028-01-31", 31, "2028-02-29"],
  ])("moves %s with anchor day %i to %s for monthly", (day, anchor, next) => {
    expect(nextMonth(day, anchor)).toBe(next);
  });

  it("goes back to the anchor day after a short month", () => {
    expect(nextMonth("2027-02-28", 31)).toBe("2027-03-31");
  });
});

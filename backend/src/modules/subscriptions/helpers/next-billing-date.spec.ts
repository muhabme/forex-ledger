import { describe, expect, it } from "@jest/globals";

import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";
import { nextBillingDate } from "@/modules/subscriptions/helpers/next-billing-date.js";

function next(day: string, billingCycle: BillingCycle, anchorDay: number) {
  return fromUtcDay(nextBillingDate(toUtcDay(day), billingCycle, anchorDay));
}

describe("nextBillingDate", () => {
  it.each([
    ["2026-12-02", "2026-12-09"],
    ["2026-11-28", "2026-12-05"],
    ["2026-12-29", "2027-01-05"],
    ["2028-02-26", "2028-03-04"],
  ])("adds a week to %s for weekly", (day, expected) => {
    expect(next(day, BillingCycle.WEEKLY, 1)).toBe(expected);
  });

  it.each([
    ["2026-11-15", 15, "2026-12-15"],
    ["2026-12-15", 15, "2027-01-15"],
    ["2027-01-31", 31, "2027-02-28"],
    ["2028-01-31", 31, "2028-02-29"],
    ["2027-01-30", 30, "2027-02-28"],
    ["2027-03-31", 31, "2027-04-30"],
  ])(
    "moves %s with anchor day %i to %s for monthly",
    (day, anchorDay, expected) => {
      expect(next(day, BillingCycle.MONTHLY, anchorDay)).toBe(expected);
    },
  );

  it("goes back to the anchor day after a short month", () => {
    const charges = ["2027-01-31"];

    for (let i = 0; i < 3; i++) {
      charges.push(next(charges[i] ?? "", BillingCycle.MONTHLY, 31));
    }

    expect(charges).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
    ]);
  });

  it.each([
    ["2026-12-15", 15, "2027-12-15"],
    ["2028-02-29", 29, "2029-02-28"],
    ["2031-02-28", 29, "2032-02-29"],
  ])(
    "moves %s with anchor day %i to %s for yearly",
    (day, anchorDay, expected) => {
      expect(next(day, BillingCycle.YEARLY, anchorDay)).toBe(expected);
    },
  );
});

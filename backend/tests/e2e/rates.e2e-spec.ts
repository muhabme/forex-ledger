import { describe, expect, it } from "@jest/globals";

import { ReplaceProvisionalRatesJob } from "@/modules/expenses/jobs/replace-provisional-rates.job.js";

import { UNREACHABLE, useTestApp } from "../helpers/app.js";
import { createExpense } from "../helpers/factories.js";

describe("Exchange rates", () => {
  const t = useTestApp();

  // Frankfurter is down, so the 0.9 saved on the 19th is used for the 20th
  async function createProvisionalExpense() {
    await createExpense(t, { currency: "USD", date: "2026-11-19" });
    t.fetchRate.mockRejectedValue(UNREACHABLE);

    return createExpense(t, { amount: 1000, currency: "USD" });
  }

  it("reuses a saved rate for the same pair and date", async () => {
    await createExpense(t, { currency: "USD" });
    await createExpense(t, { currency: "USD" });

    expect(t.fetchRate).toHaveBeenCalledTimes(1);
  });

  it("uses the last saved rate and marks the expense provisional", async () => {
    expect(await createProvisionalExpense()).toMatchObject({
      homeAmount: 900,
      rateDate: "2026-11-19",
      provisional: true,
    });
  });

  it("replaces the rate and amount once Frankfurter answers", async () => {
    const expense = await createProvisionalExpense();

    t.fetchRate.mockResolvedValue({ rate: "0.8", date: "2026-11-20" });
    await t.app.get(ReplaceProvisionalRatesJob).run();

    const response = await t.api().get(`/api/expenses/${expense.id}`);

    expect(response.body).toMatchObject({
      homeAmount: 800,
      rateDate: "2026-11-20",
      provisional: false,
    });
  });
});

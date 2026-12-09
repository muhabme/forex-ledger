import { describe, expect, it } from "@jest/globals";

import { useTestApp } from "../helpers/app.js";
import {
  categoryId,
  createExpense,
  createSubscription,
} from "../helpers/factories.js";

describe("GET /api/summary", () => {
  const t = useTestApp();

  it("totals the month per category and subscription", async () => {
    await createExpense(t, { amount: 2000 });
    // 100.00 USD * 0.9 = 90.00 EUR
    await createExpense(t, {
      amount: 10000,
      currency: "USD",
      categoryId: await categoryId(t, "Travel"),
    });
    // Charged on the 15th of each month from November on
    await createSubscription(t, { nextBillingDate: "2026-11-15" });

    const response = await t.api().get("/api/summary?month=2026-11");

    expect(response.body).toMatchObject({
      total: 12599,
      categories: [
        { name: "Travel", total: 9000, count: 1 },
        { name: "Groceries", total: 2000, count: 1 },
      ],
      subscriptions: { total: 1599, items: [{ name: "Netflix", count: 1 }] },
    });
  });
});

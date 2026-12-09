import { describe, expect, it } from "@jest/globals";

import { useTestApp } from "../helpers/app.js";
import { createExpense, listExpenses } from "../helpers/factories.js";

describe("/api/expenses", () => {
  const t = useTestApp();

  it("responds 201 with the saved expense", async () => {
    // 10.00 USD * 0.9 = 9.00 EUR
    expect(await createExpense(t, { amount: 1000, currency: "USD" })).toEqual({
      id: expect.any(String),
      amount: 1000,
      currency: "USD",
      date: "2026-11-20",
      categoryId: expect.any(String),
      description: null,
      subscriptionId: null,
      homeCurrency: "EUR",
      homeAmount: 900,
      rate: "0.9",
      rateDate: "2026-11-20",
      provisional: false,
    });
  });

  it("responds 400 for an invalid expense", async () => {
    const response = await t
      .api()
      .post("/api/expenses")
      .send({ amount: 12.5, currency: "XYZ", date: "2026-11-20" })
      .expect(400);

    expect(response.body).toMatchObject({ exception: "VALIDATION_EXCEPTION" });
  });

  it("lists the month", async () => {
    await createExpense(t, { description: "Bread", date: "2026-11-02" });
    await createExpense(t, { description: "Milk", date: "2026-11-28" });
    await createExpense(t, { description: "Cheese", date: "2026-12-01" });

    expect(await listExpenses(t)).toMatchObject([
      { description: "Milk" },
      { description: "Bread" },
    ]);
  });

  it("responds with the expense", async () => {
    const expense = await createExpense(t);

    await t.api().get(`/api/expenses/${expense.id}`).expect(200, expense);
  });

  it("uses the rate of the new date when the date changes", async () => {
    const expense = await createExpense(t, { amount: 1000, currency: "USD" });

    t.fetchRate.mockResolvedValue({ rate: "0.8", date: "2026-11-21" });

    await t
      .api()
      .patch(`/api/expenses/${expense.id}`)
      .send({ date: "2026-11-21" })
      .expect(200)
      .expect((response) => {
        expect(response.body).toMatchObject({ rate: "0.8", homeAmount: 800 });
      });
  });

  it("deletes the expense and nothing else", async () => {
    const kept = await createExpense(t);
    const deleted = await createExpense(t);

    await t.api().delete(`/api/expenses/${deleted.id}`).expect(204);

    expect(await listExpenses(t)).toEqual([kept]);
  });
});

import type { TestApp } from "./app.js";

export interface Body {
  id: string;
  [field: string]: unknown;
}

export function daysFromToday(days: number): string {
  const date = new Date();

  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
}

export async function categoryId(t: TestApp, name: string): Promise<string> {
  const category = await t.db.collection("categories").findOne({ name });

  return String(category?._id);
}

export async function createExpense(
  t: TestApp,
  fields: Record<string, unknown> = {},
): Promise<Body> {
  const response = await t
    .api()
    .post("/api/expenses")
    .send({
      amount: 1250,
      currency: "EUR",
      date: "2026-11-20",
      categoryId: await categoryId(t, "Groceries"),
      ...fields,
    })
    .expect(201);

  return response.body as Body;
}

export async function createSubscription(
  t: TestApp,
  fields: Record<string, unknown> = {},
): Promise<Body> {
  const response = await t
    .api()
    .post("/api/subscriptions")
    .send({
      name: "Netflix",
      price: 1599,
      currency: "EUR",
      billingCycle: "monthly",
      nextBillingDate: daysFromToday(10),
      categoryId: await categoryId(t, "Entertainment"),
      ...fields,
    })
    .expect(201);

  return response.body as Body;
}

export async function listExpenses(t: TestApp, month = "2026-11") {
  const response = await t.api().get(`/api/expenses?month=${month}`);

  return response.body as Body[];
}

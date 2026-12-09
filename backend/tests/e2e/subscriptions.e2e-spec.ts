import { describe, expect, it } from "@jest/globals";

import { useTestApp } from "../helpers/app.js";
import { createSubscription, daysFromToday } from "../helpers/factories.js";

describe("/api/subscriptions", () => {
  const t = useTestApp();

  it("responds 201 with the new subscription", async () => {
    expect(await createSubscription(t)).toMatchObject({
      name: "Netflix",
      price: 1599,
      billingCycle: "monthly",
      nextBillingDate: daysFromToday(10),
    });
  });

  it("changes only the fields sent", async () => {
    const subscription = await createSubscription(t);

    const response = await t
      .api()
      .patch(`/api/subscriptions/${subscription.id}`)
      .send({ price: 1799 })
      .expect(200);

    expect(response.body).toEqual({ ...subscription, price: 1799 });
  });

  it("keeps the charges when the subscription is deleted", async () => {
    // Due today, so it is charged once right away
    const subscription = await createSubscription(t, {
      nextBillingDate: daysFromToday(0),
    });

    await t.api().delete(`/api/subscriptions/${subscription.id}`).expect(204);

    expect(await t.db.collection("expenses").countDocuments()).toBe(1);
  });

  it("estimates the next charge at today's rate", async () => {
    await createSubscription(t, { currency: "USD" });

    const response = await t.api().get("/api/subscriptions").expect(200);

    expect(response.body).toMatchObject([
      // 15.99 USD * 0.9 = 14.391 EUR -> 14.39
      { estimate: { homeCurrency: "EUR", amount: 1439, provisional: false } },
    ]);
  });
});

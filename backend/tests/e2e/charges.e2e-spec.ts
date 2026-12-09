import { describe, expect, it } from "@jest/globals";
import mongoose from "mongoose";

import { toUtcDay } from "@/lib/helpers/utc-day.js";
import { ChargeSubscriptionsJob } from "@/modules/subscriptions/jobs/charge-subscriptions.job.js";

import { useTestApp } from "../helpers/app.js";
import {
  categoryId,
  createSubscription,
  daysFromToday,
} from "../helpers/factories.js";

describe("Subscription charges", () => {
  const t = useTestApp();

  // Straight into the database, since saving one through the API charges it
  async function insertSubscription(name: string, nextBillingDate: string) {
    await t.db.collection("subscriptions").insertOne({
      name,
      price: 1599,
      currency: "EUR",
      billingCycle: "monthly",
      nextBillingDate: toUtcDay(nextBillingDate),
      anchorDay: toUtcDay(nextBillingDate).getUTCDate(),
      category: new mongoose.Types.ObjectId(await categoryId(t, "Health")),
    });
  }

  it("catches up on missed charges", async () => {
    const subscription = await createSubscription(t, {
      billingCycle: "weekly",
      nextBillingDate: daysFromToday(-14),
    });

    expect(subscription.nextBillingDate).toBe(daysFromToday(7));
    expect(await t.db.collection("expenses").countDocuments()).toBe(3);
  });

  it("charges what is due when the daily job runs", async () => {
    await insertSubscription("Gym", daysFromToday(0));
    await insertSubscription("Netflix", daysFromToday(1));

    await t.app.get(ChargeSubscriptionsJob).run();

    const expenses = await t.db.collection("expenses").find().toArray();

    expect(expenses).toMatchObject([{ description: "Gym" }]);
  });
});

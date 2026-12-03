import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { ServiceUnavailableException } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { SchedulerRegistry } from "@nestjs/schedule";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import mongoose from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";
import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { ChargeSubscriptionsJob } from "@/modules/subscriptions/jobs/charge-subscriptions.job.js";

const DAY = 24 * 60 * 60 * 1000;

// Charging depends on today, so the dates here are relative to it
function daysFromToday(days: number): string {
  return fromUtcDay(new Date(Date.now() + days * DAY));
}

async function waitUntil(isDone: () => Promise<boolean>): Promise<void> {
  const deadline = Date.now() + 5_000;

  while (!(await isDone())) {
    if (Date.now() > deadline) {
      throw new Error("Timed out waiting for the condition");
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

describe("Charging subscriptions every day", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let entertainment: string;
  // Stands in for Frankfurter so the tests never reach the network
  const fetchRate = jest.fn<FrankfurterClient["fetchRate"]>();

  async function startApp(): Promise<INestApplication<App>> {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(FrankfurterClient)
      .useValue({ fetchRate })
      .compile();
    const started = moduleRef.createNestApplication<INestApplication<App>>();

    configureApp(started);
    await started.init();

    return started;
  }

  // Saved straight to the database, since POST would charge it right away
  async function insertSubscription(
    currency: string,
    nextBillingDate: string,
  ): Promise<string> {
    const day = toUtcDay(nextBillingDate);
    const { insertedId } = await connection
      .collection("subscriptions")
      .insertOne({
        name: `${currency} plan`,
        price: 1000,
        currency,
        billingCycle: "weekly",
        nextBillingDate: day,
        anchorDay: day.getUTCDate(),
        category: new mongoose.Types.ObjectId(entertainment),
      });

    return String(insertedId);
  }

  async function nextBillingDate(id: string): Promise<string | undefined> {
    const subscription = await connection
      .collection<{ nextBillingDate: Date }>("subscriptions")
      .findOne({ _id: new mongoose.Types.ObjectId(id) });

    return subscription === null
      ? undefined
      : fromUtcDay(subscription.nextBillingDate);
  }

  async function chargeDays(id: string): Promise<string[]> {
    const expenses = await connection
      .collection<{ date: Date }>("expenses")
      .find({ subscription: new mongoose.Types.ObjectId(id) })
      .sort({ date: 1 })
      .toArray();

    return expenses.map(({ date }) => fromUtcDay(date));
  }

  beforeAll(async () => {
    app = await startApp();
    connection = app.get<Connection>(getConnectionToken());

    const category = await connection
      .collection("categories")
      .findOne({ name: "Entertainment" });

    entertainment = String(category?._id);

    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200);
  });

  beforeEach(() => {
    fetchRate.mockReset();
    fetchRate.mockImplementation((_base, _quote, date) =>
      Promise.resolve({ rate: "0.9", date }),
    );
  });

  afterEach(async () => {
    await connection.collection("subscriptions").deleteMany({});
    await connection.collection("expenses").deleteMany({});
    await connection.collection("rates").deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  it("charges every due subscription and leaves the others alone", async () => {
    const missed = await insertSubscription("USD", daysFromToday(-7));
    const dueToday = await insertSubscription("GBP", daysFromToday(0));
    const later = await insertSubscription("CHF", daysFromToday(1));

    await app.get(ChargeSubscriptionsJob).run();

    expect(await chargeDays(missed)).toEqual([
      daysFromToday(-7),
      daysFromToday(0),
    ]);
    expect(await nextBillingDate(missed)).toBe(daysFromToday(7));
    expect(await chargeDays(dueToday)).toEqual([daysFromToday(0)]);
    expect(await nextBillingDate(dueToday)).toBe(daysFromToday(7));
    expect(await chargeDays(later)).toEqual([]);
    expect(await nextBillingDate(later)).toBe(daysFromToday(1));
  });

  it("keeps going after a subscription it can't charge, which stays due", async () => {
    fetchRate.mockImplementation((base, _quote, date) =>
      base === "USD"
        ? Promise.reject(
            new ServiceUnavailableException(
              "Exchange rates are unavailable right now. Try again later.",
            ),
          )
        : Promise.resolve({ rate: "0.9", date }),
    );

    const failing = await insertSubscription("USD", daysFromToday(-1));
    const working = await insertSubscription("GBP", daysFromToday(0));

    await app.get(ChargeSubscriptionsJob).run();

    expect(await chargeDays(failing)).toEqual([]);
    expect(await nextBillingDate(failing)).toBe(daysFromToday(-1));
    expect(await chargeDays(working)).toEqual([daysFromToday(0)]);
  });

  it("charges each day once when runs are started together", async () => {
    const id = await insertSubscription("USD", daysFromToday(-14));
    const job = app.get(ChargeSubscriptionsJob);

    await Promise.all([job.run(), job.run()]);

    expect(await chargeDays(id)).toEqual([
      daysFromToday(-14),
      daysFromToday(-7),
      daysFromToday(0),
    ]);
  });

  it("runs every day at midnight UTC", () => {
    const job = app.get(SchedulerRegistry).getCronJob("charge-subscriptions");

    expect(String(job.cronTime.source)).toBe("0 0 * * *");
    expect(job.cronTime.timeZone).toBe("UTC");
  });

  it("runs when the back end starts", async () => {
    const id = await insertSubscription("USD", daysFromToday(-7));
    const restarted = await startApp();

    try {
      // The startup run doesn't hold up startup, so wait for it to finish
      await waitUntil(
        async () => (await nextBillingDate(id)) === daysFromToday(7),
      );
    } finally {
      await restarted.close();
    }

    expect(await chargeDays(id)).toEqual([daysFromToday(-7), daysFromToday(0)]);
  });
});

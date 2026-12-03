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
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import mongoose from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";
import { fromUtcDay, toUtcDay } from "@/lib/helpers/utc-day.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";
import { BillingCycle } from "@/modules/subscriptions/enums/billing-cycle.enum.js";
import { nextBillingDate } from "@/modules/subscriptions/helpers/next-billing-date.js";

const DAY = 24 * 60 * 60 * 1000;

// Charging depends on today, so the dates here are relative to it
function daysFromToday(days: number): string {
  return fromUtcDay(new Date(Date.now() + days * DAY));
}

describe("Charging subscriptions", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let entertainment: string;
  // Stands in for Frankfurter so the tests never reach the network
  const fetchRate = jest.fn<FrankfurterClient["fetchRate"]>();

  function gym(overrides: object = {}) {
    return {
      name: "Gym",
      price: 1000,
      currency: "USD",
      billingCycle: "weekly",
      nextBillingDate: daysFromToday(0),
      categoryId: entertainment,
      ...overrides,
    };
  }

  async function create(body: object) {
    const response = await request(app.getHttpServer())
      .post("/api/subscriptions")
      .send(body)
      .expect(201);

    return response.body as { id: string; nextBillingDate: string };
  }

  async function patch(id: string, body: object) {
    const response = await request(app.getHttpServer())
      .patch(`/api/subscriptions/${id}`)
      .send(body)
      .expect(200);

    return response.body as { id: string; nextBillingDate: string };
  }

  // The days of the subscription's charges, oldest first
  async function chargeDays(id: string): Promise<string[]> {
    const expenses = await connection
      .collection<{ date: Date }>("expenses")
      .find({ subscription: new mongoose.Types.ObjectId(id) })
      .sort({ date: 1 })
      .toArray();

    return expenses.map(({ date }) => fromUtcDay(date));
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(FrankfurterClient)
      .useValue({ fetchRate })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    connection = app.get<Connection>(getConnectionToken());

    const category = await connection
      .collection("categories")
      .findOne({ name: "Entertainment" });

    entertainment = String(category?._id);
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

  // Runs first, since the home currency can't be unset once chosen
  it("waits for a home currency, then catches up on the next change", async () => {
    const { id, nextBillingDate } = await create(
      gym({ nextBillingDate: daysFromToday(-7) }),
    );

    expect(nextBillingDate).toBe(daysFromToday(-7));
    expect(await chargeDays(id)).toEqual([]);

    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200);

    expect(await patch(id, { price: 1200 })).toMatchObject({
      nextBillingDate: daysFromToday(7),
    });
    expect(await chargeDays(id)).toEqual([daysFromToday(-7), daysFromToday(0)]);
  });

  it("records every missed charge as an expense and moves nextBillingDate past today", async () => {
    const { id, nextBillingDate } = await create(
      gym({ nextBillingDate: daysFromToday(-14) }),
    );

    expect(nextBillingDate).toBe(daysFromToday(7));
    expect(await chargeDays(id)).toEqual([
      daysFromToday(-14),
      daysFromToday(-7),
      daysFromToday(0),
    ]);

    const response = await request(app.getHttpServer())
      .get(`/api/expenses?month=${daysFromToday(0).slice(0, 7)}`)
      .expect(200);

    expect(response.body).toContainEqual({
      id: expect.any(String),
      amount: 1000,
      currency: "USD",
      date: daysFromToday(0),
      categoryId: entertainment,
      description: "Gym",
      subscriptionId: id,
      homeCurrency: "EUR",
      // 10.00 USD × 0.9 = 9.00 EUR
      homeAmount: 900,
      rate: "0.9",
      rateDate: daysFromToday(0),
      provisional: false,
    });
  });

  it("charges a monthly subscription due today and moves it a month on", async () => {
    const today = toUtcDay(daysFromToday(0));
    const { id, nextBillingDate: next } = await create(
      gym({ billingCycle: "monthly" }),
    );

    expect(next).toBe(
      fromUtcDay(
        nextBillingDate(today, BillingCycle.MONTHLY, today.getUTCDate()),
      ),
    );
    expect(await chargeDays(id)).toEqual([daysFromToday(0)]);
  });

  it("charges nothing before the next billing date", async () => {
    const { id, nextBillingDate } = await create(
      gym({ nextBillingDate: daysFromToday(1) }),
    );

    expect(nextBillingDate).toBe(daysFromToday(1));
    expect(await chargeDays(id)).toEqual([]);
  });

  it("catches up when PATCH moves the next billing date into the past", async () => {
    const { id } = await create(gym({ nextBillingDate: daysFromToday(3) }));

    expect(
      await patch(id, { nextBillingDate: daysFromToday(-7) }),
    ).toMatchObject({ nextBillingDate: daysFromToday(7) });
    expect(await chargeDays(id)).toEqual([daysFromToday(-7), daysFromToday(0)]);
  });

  it("never records a deleted charge again", async () => {
    const { id } = await create(gym({ nextBillingDate: daysFromToday(-7) }));
    const missed = await connection
      .collection("expenses")
      .findOne({ date: toUtcDay(daysFromToday(-7)) });

    await request(app.getHttpServer())
      .delete(`/api/expenses/${String(missed?._id)}`)
      .expect(204);

    expect(await patch(id, { price: 1200 })).toMatchObject({
      nextBillingDate: daysFromToday(7),
    });
    expect(await chargeDays(id)).toEqual([daysFromToday(0)]);
  });

  it("charges each day once when two requests catch up at the same time", async () => {
    const { id } = await create(gym({ nextBillingDate: daysFromToday(1) }));

    await Promise.all([
      patch(id, { nextBillingDate: daysFromToday(-14) }),
      patch(id, { nextBillingDate: daysFromToday(-14) }),
    ]);

    expect(await chargeDays(id)).toEqual([
      daysFromToday(-14),
      daysFromToday(-7),
      daysFromToday(0),
    ]);
  });

  it("still saves the subscription when no rate can be found, and keeps the charge due", async () => {
    fetchRate.mockRejectedValue(
      new ServiceUnavailableException(
        "Exchange rates are unavailable right now. Try again later.",
      ),
    );

    const { id, nextBillingDate } = await create(
      gym({ nextBillingDate: daysFromToday(-7) }),
    );

    expect(nextBillingDate).toBe(daysFromToday(-7));
    expect(await chargeDays(id)).toEqual([]);
  });

  it("keeps the charges when the subscription is deleted", async () => {
    const { id } = await create(gym());

    await request(app.getHttpServer())
      .delete(`/api/subscriptions/${id}`)
      .expect(204);

    expect(await chargeDays(id)).toEqual([daysFromToday(0)]);
  });

  it("responds 409 when a charge is moved onto another charge's day", async () => {
    await create(gym({ nextBillingDate: daysFromToday(-7) }));

    const missed = await connection
      .collection("expenses")
      .findOne({ date: toUtcDay(daysFromToday(-7)) });
    const response = await request(app.getHttpServer())
      .patch(`/api/expenses/${String(missed?._id)}`)
      .send({ date: daysFromToday(0) })
      .expect(409);

    expect(response.body).toMatchObject({
      message: "This subscription already has a charge on that day.",
    });
  });
});

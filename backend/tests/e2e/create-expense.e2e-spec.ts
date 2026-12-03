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
import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import { Types } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";

describe("POST /api/expenses", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let groceries: string;
  // Stands in for Frankfurter, so the tests never reach the network.
  const fetchRate = jest.fn<FrankfurterClient["fetchRate"]>();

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
      .findOne({ name: "Groceries" });

    groceries = String(category?._id);

    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EGP" })
      .expect(200);
  });

  beforeEach(() => {
    fetchRate.mockReset();
    fetchRate.mockImplementation((_base, _quote, date) =>
      Promise.resolve({ rate: "53.1234", date }),
    );
  });

  afterEach(async () => {
    await connection.collection("expenses").deleteMany({});
    await connection.collection("rates").deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  it("responds 201 with the saved expense", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({
        amount: 1250,
        currency: "EUR",
        date: "2026-11-20",
        categoryId: groceries,
        description: "Lunch",
      })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      amount: 1250,
      currency: "EUR",
      date: "2026-11-20",
      categoryId: groceries,
      description: "Lunch",
      subscriptionId: null,
      homeCurrency: "EGP",
      // 12.50 EUR × 53.1234 = 664.0425 EGP -> 664.04
      homeAmount: 66404,
      rate: "53.1234",
      rateDate: "2026-11-20",
      provisional: false,
    });
    expect(fetchRate).toHaveBeenCalledWith("EUR", "EGP", "2026-11-20");
  });

  it("saves the expense to the database", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({
        amount: 980,
        currency: "JPY",
        date: "2026-11-21",
        categoryId: groceries,
      })
      .expect(201);
    const { id } = response.body as { id: string };

    const saved = await connection.collection("expenses").findOne();

    expect(saved?._id.toString()).toBe(id);
    expect(saved).toMatchObject({
      amount: 980,
      currency: "JPY",
      date: new Date("2026-11-21T00:00:00.000Z"),
      category: new Types.ObjectId(groceries),
      homeCurrency: "EGP",
      // 980 JPY × 53.1234 = 52060.932 EGP -> 52060.93
      homeAmount: 5206093,
      rate: "53.1234",
      rateDate: new Date("2026-11-21T00:00:00.000Z"),
    });
  });

  it("keeps the expense's date and stores the earlier date its rate is from", async () => {
    // Asked for Sunday 22 Nov, Frankfurter answers with Friday's rate
    fetchRate.mockResolvedValue({ rate: "53.1234", date: "2026-11-20" });

    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ ...VALID_EXPENSE, categoryId: groceries, date: "2026-11-22" })
      .expect(201);

    expect(response.body).toMatchObject({
      date: "2026-11-22",
      rateDate: "2026-11-20",
    });
  });

  it("uses a rate of 1 without asking Frankfurter for the home currency", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ ...VALID_EXPENSE, categoryId: groceries, currency: "EGP" })
      .expect(201);

    expect(response.body).toMatchObject({
      amount: 1250,
      homeAmount: 1250,
      rate: "1",
      rateDate: "2026-11-20",
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it("responds 409 until a home currency is chosen", async () => {
    const settings = connection.collection("settings");
    const saved = await settings.findOne();

    await settings.deleteMany({});

    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ ...VALID_EXPENSE, categoryId: groceries })
      .expect(409);

    await settings.insertOne(saved ?? {});

    expect(response.body).toMatchObject({
      message: "Choose a home currency first.",
    });
    expect(await connection.collection("expenses").countDocuments()).toBe(0);
  });

  it.each([
    [
      503,
      ServiceUnavailableException,
      "Exchange rates are unavailable right now. Try again later.",
    ],
    [
      422,
      UnprocessableEntityException,
      "No exchange rate from EUR to EGP exists for 2026-11-20.",
    ],
  ])(
    "responds %i and saves nothing when Frankfurter has no rate",
    async (status, Exception, message) => {
      fetchRate.mockRejectedValue(new Exception(message));

      const response = await request(app.getHttpServer())
        .post("/api/expenses")
        .send({ ...VALID_EXPENSE, categoryId: groceries })
        .expect(status);

      expect(response.body).toMatchObject({ message });
      expect(await connection.collection("expenses").countDocuments()).toBe(0);
    },
  );

  it("returns a null description when none is given", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({
        amount: 500,
        currency: "KWD",
        date: "2026-11-22",
        categoryId: groceries,
      })
      .expect(201);

    expect(response.body).toMatchObject({ description: null });
  });

  describe("rates", () => {
    async function post(date: string): Promise<void> {
      await request(app.getHttpServer())
        .post("/api/expenses")
        .send({ ...VALID_EXPENSE, categoryId: groceries, date })
        .expect(201);
    }

    it("asks Frankfurter once per pair and date, then reuses the saved rate", async () => {
      await post("2026-11-20");
      await post("2026-11-20");
      await post("2026-11-21");

      expect(fetchRate.mock.calls).toEqual([
        ["EUR", "EGP", "2026-11-20"],
        ["EUR", "EGP", "2026-11-21"],
      ]);
    });

    it("saves each rate with the day it is from", async () => {
      fetchRate.mockResolvedValue({ rate: "53.1234", date: "2026-11-20" });

      await post("2026-11-22");

      expect(
        await connection
          .collection("rates")
          .findOne({}, { projection: { _id: 0 } }),
      ).toMatchObject({
        base: "EUR",
        quote: "EGP",
        date: new Date("2026-11-22T00:00:00.000Z"),
        rate: "53.1234",
        rateDate: new Date("2026-11-20T00:00:00.000Z"),
      });
    });

    describe("when Frankfurter cannot be reached", () => {
      const unreachable = () =>
        fetchRate.mockRejectedValue(
          new ServiceUnavailableException(
            "Exchange rates are unavailable right now. Try again later.",
          ),
        );

      it("uses the last saved rate and marks the expense provisional", async () => {
        fetchRate.mockResolvedValueOnce({ rate: "52.9", date: "2026-11-17" });
        await post("2026-11-17");
        fetchRate.mockResolvedValueOnce({ rate: "53.0", date: "2026-11-18" });
        await post("2026-11-18");
        unreachable();

        const response = await request(app.getHttpServer())
          .post("/api/expenses")
          .send({ ...VALID_EXPENSE, categoryId: groceries, date: "2026-11-20" })
          .expect(201);

        expect(response.body).toMatchObject({
          date: "2026-11-20",
          // 12.50 EUR × 53.0 = 662.50 EGP
          homeAmount: 66250,
          rate: "53.0",
          rateDate: "2026-11-18",
          provisional: true,
        });
      });

      it("does not save the fallback as the rate of the new day", async () => {
        await post("2026-11-18");
        unreachable();
        await post("2026-11-20");

        expect(await connection.collection("rates").countDocuments()).toBe(1);
      });

      it("ignores saved rates from later days", async () => {
        await post("2026-11-25");
        unreachable();

        await request(app.getHttpServer())
          .post("/api/expenses")
          .send({ ...VALID_EXPENSE, categoryId: groceries, date: "2026-11-20" })
          .expect(503);
      });
    });

    it("does not save today's rate, which Frankfurter may still update", async () => {
      const today = new Date().toISOString().slice(0, 10);

      await post(today);
      await post(today);

      expect(fetchRate).toHaveBeenCalledTimes(2);
      expect(await connection.collection("rates").countDocuments()).toBe(0);
    });
  });

  it("accepts today's date", async () => {
    const today = new Date().toISOString().slice(0, 10);

    await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ ...VALID_EXPENSE, categoryId: groceries, date: today })
      .expect(201);
  });

  it("drops properties the request does not declare", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ ...VALID_EXPENSE, categoryId: groceries, isAdmin: true })
      .expect(201);

    expect(response.body).not.toHaveProperty("isAdmin");
    expect(
      await connection.collection("expenses").findOne(),
    ).not.toHaveProperty("isAdmin");
  });

  it("accepts tomorrow in UTC, which is already today further east", async () => {
    const tomorrow = utcDay(1);

    // Frankfurter answers a day that hasn't started with its latest rate
    fetchRate.mockResolvedValue({ rate: "53.1234", date: utcDay(0) });

    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ ...VALID_EXPENSE, categoryId: groceries, date: tomorrow })
      .expect(201);

    expect(response.body).toMatchObject({
      date: tomorrow,
      rateDate: utcDay(0),
      homeAmount: 66404,
      provisional: false,
    });
    // That rate can still change, so it isn't saved for the day
    expect(await connection.collection("rates").countDocuments()).toBe(0);
  });

  it("responds 400 with every invalid property and its failed rules", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({
        ...VALID_EXPENSE,
        categoryId: groceries,
        amount: 12.5,
        currency: "XYZ",
      })
      .expect(400);

    expect(response.body).toEqual({
      status: 400,
      exception: "VALIDATION_EXCEPTION",
      message: "The given data was invalid.",
      errors: [
        {
          property: "amount",
          constraints: { isInt: "amount must be an integer number" },
        },
        {
          property: "currency",
          constraints: { isIn: "currency must be a supported currency" },
        },
      ],
    });
  });

  it.each([
    ["amount is missing", { amount: undefined }, "amount"],
    ["amount has decimals", { amount: 12.5 }, "amount"],
    ["amount is zero", { amount: 0 }, "amount"],
    ["amount is negative", { amount: -100 }, "amount"],
    ["amount is a string", { amount: "1250" }, "amount"],
    ["currency is missing", { currency: undefined }, "currency"],
    ["currency is not supported", { currency: "XYZ" }, "currency"],
    ["currency is lower case", { currency: "eur" }, "currency"],
    ["date is missing", { date: undefined }, "date"],
    ["date is not YYYY-MM-DD", { date: "20/11/2026" }, "date"],
    ["date includes a time", { date: "2026-11-20T10:00:00Z" }, "date"],
    ["date is not a real day", { date: "2026-02-30" }, "date"],
    ["date is two days ahead of UTC", { date: utcDay(2) }, "date"],
    ["categoryId is missing", { categoryId: undefined }, "categoryId"],
    ["categoryId is not an id", { categoryId: "groceries" }, "categoryId"],
    [
      "categoryId belongs to no category",
      { categoryId: "6745a1c2e4b0a1b2c3d4e5f6" },
      "categoryId",
    ],
    ["description is not a string", { description: 42 }, "description"],
    [
      "description is longer than 200 characters",
      { description: "a".repeat(201) },
      "description",
    ],
  ])("responds 400 when %s", async (_case, override, property) => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ ...VALID_EXPENSE, categoryId: groceries, ...override })
      .expect(400);
    const { errors } = response.body as { errors: { property: string }[] };

    expect(errors.map((error) => error.property)).toEqual([property]);
    expect(await connection.collection("expenses").countDocuments()).toBe(0);
  });
});

const VALID_EXPENSE = {
  amount: 1250,
  currency: "EUR",
  date: "2026-11-20",
  description: "Lunch",
};

// Today in UTC, moved by a number of days
function utcDay(daysAhead: number): string {
  const date = new Date();

  date.setUTCDate(date.getUTCDate() + daysAhead);

  return date.toISOString().slice(0, 10);
}

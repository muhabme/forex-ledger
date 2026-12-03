import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

const UNKNOWN_ID = "6745a1c2e4b0a1b2c3d4e5f6";

describe("GET /api/expenses", () => {
  let app: INestApplication<App>;
  let groceries: string;
  let travel: string;

  async function post(
    date: string,
    categoryId: string,
    description: string,
  ): Promise<void> {
    await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ amount: 500, currency: "EUR", date, categoryId, description })
      .expect(201);
  }

  async function list(query: string): Promise<{ description: string }[]> {
    const response = await request(app.getHttpServer())
      .get(`/api/expenses?${query}`)
      .expect(200);

    return response.body as { description: string }[];
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    const categories = app
      .get<Connection>(getConnectionToken())
      .collection("categories");

    groceries = String((await categories.findOne({ name: "Groceries" }))?._id);
    travel = String((await categories.findOne({ name: "Travel" }))?._id);

    // Expenses in the home currency (EUR) use a rate of 1, so no test here
    // asks Frankfurter for a rate.
    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200);

    await post("2026-10-31", groceries, "Last day of October");
    await post("2026-11-01", groceries, "First day of November");
    await post("2026-11-15", travel, "Train");
    await post("2026-11-15", groceries, "Market");
    await post("2026-11-30", travel, "Last day of November");
    await post("2026-12-01", groceries, "First day of December");
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists the month's expenses, newest first", async () => {
    const expenses = await list("month=2026-11");

    expect(expenses.map(({ description }) => description)).toEqual([
      "Last day of November",
      // Same day: the one added last comes first.
      "Market",
      "Train",
      "First day of November",
    ]);
  });

  it("returns each expense in the same shape as POST", async () => {
    const [expense] = await list("month=2026-12");

    expect(expense).toEqual({
      id: expect.any(String),
      amount: 500,
      currency: "EUR",
      date: "2026-12-01",
      categoryId: groceries,
      description: "First day of December",
      subscriptionId: null,
      homeCurrency: "EUR",
      homeAmount: 500,
      rate: "1",
      rateDate: "2026-12-01",
      provisional: false,
    });
  });

  it("narrows the month to one category", async () => {
    const expenses = await list(`month=2026-11&categoryId=${travel}`);

    expect(expenses.map(({ description }) => description)).toEqual([
      "Last day of November",
      "Train",
    ]);
  });

  it("returns an empty list for a month without expenses", async () => {
    expect(await list("month=2026-09")).toEqual([]);
  });

  it.each([
    ["the month is missing", "", "month"],
    ["the month is not YYYY-MM", "month=2026-1", "month"],
    ["the month does not exist", "month=2026-13", "month"],
    ["the month is a word", "month=november", "month"],
    [
      "the category is not an id",
      "month=2026-11&categoryId=travel",
      "categoryId",
    ],
    [
      "the category does not exist",
      `month=2026-11&categoryId=${UNKNOWN_ID}`,
      "categoryId",
    ],
  ])("responds 400 when %s", async (_case, query, property) => {
    const response = await request(app.getHttpServer())
      .get(`/api/expenses?${query}`)
      .expect(400);
    const { errors } = response.body as { errors: { property: string }[] };

    expect(errors.map((error) => error.property)).toEqual([property]);
  });
});

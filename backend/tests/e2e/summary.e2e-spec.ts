import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { ServiceUnavailableException } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";

describe("GET /api/summary", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  const categoryIds: Record<string, string> = {};
  // Stands in for Frankfurter so the tests never reach the network
  const fetchRate = jest.fn<FrankfurterClient["fetchRate"]>();

  async function post(
    amount: number,
    currency: string,
    date: string,
    category: string,
  ): Promise<void> {
    await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ amount, currency, date, categoryId: categoryIds[category] })
      .expect(201);
  }

  async function summary(month: string, status = 200) {
    const response = await request(app.getHttpServer())
      .get(`/api/summary?month=${month}`)
      .expect(status);

    return response.body as Record<string, unknown>;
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

    for (const category of await connection
      .collection("categories")
      .find()
      .toArray()) {
      categoryIds[String(category.name)] = String(category._id);
    }

    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200);

    fetchRate.mockImplementation((_base, _quote, date) =>
      Promise.resolve({ rate: "0.9", date }),
    );

    await post(2000, "EUR", "2026-11-03", "Groceries");
    await post(1500, "EUR", "2026-11-20", "Groceries");
    // 100.00 USD × 0.9 = 90.00 EUR
    await post(10000, "USD", "2026-11-12", "Travel");
    await post(800, "EUR", "2026-11-30", "Eating out");
    await post(99999, "EUR", "2026-10-31", "Travel");
    await post(99999, "EUR", "2026-12-01", "Travel");
  });

  afterAll(async () => {
    await app.close();
  });

  it("totals the month per category in the home currency, largest first", async () => {
    expect(await summary("2026-11")).toEqual({
      month: "2026-11",
      homeCurrency: "EUR",
      total: 13300,
      provisional: false,
      categories: [
        {
          categoryId: categoryIds.Travel,
          name: "Travel",
          total: 9000,
          count: 1,
        },
        {
          categoryId: categoryIds.Groceries,
          name: "Groceries",
          total: 3500,
          count: 2,
        },
        {
          categoryId: categoryIds["Eating out"],
          name: "Eating out",
          total: 800,
          count: 1,
        },
      ],
    });
  });

  it("returns zero and no categories for a month without expenses", async () => {
    expect(await summary("2026-09")).toMatchObject({
      total: 0,
      provisional: false,
      categories: [],
    });
  });

  it("says when a total includes a provisional rate", async () => {
    fetchRate.mockRejectedValueOnce(
      new ServiceUnavailableException(
        "Exchange rates are unavailable right now. Try again later.",
      ),
    );
    // Falls back to the USD rate saved for 12 Nov
    await post(1000, "USD", "2026-11-25", "Travel");

    expect(await summary("2026-11")).toMatchObject({
      total: 14200,
      provisional: true,
    });
  });

  it("responds 409 until a home currency is chosen", async () => {
    const settings = connection.collection("settings");
    const saved = await settings.findOne();

    await settings.deleteMany({});

    const body = await summary("2026-11", 409);

    await settings.insertOne(saved ?? {});

    expect(body).toMatchObject({ message: "Choose a home currency first." });
  });

  it.each(["", "2026-13", "2026-1", "november"])(
    "responds 400 for the month %j",
    async (month) => {
      const { errors } = (await summary(month, 400)) as {
        errors: { property: string }[];
      };

      expect(errors.map(({ property }) => property)).toEqual(["month"]);
    },
  );
});

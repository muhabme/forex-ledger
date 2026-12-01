import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import { Types } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

describe("POST /api/expenses", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let groceries: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    connection = app.get<Connection>(getConnectionToken());

    const category = await connection
      .collection("categories")
      .findOne({ name: "Groceries" });

    groceries = String(category?._id);
  });

  afterEach(async () => {
    await connection.collection("expenses").deleteMany({});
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
    });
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
    });
  });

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
    ["date is in the future", { date: tomorrow() }, "date"],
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

function tomorrow(): string {
  const date = new Date();

  date.setUTCDate(date.getUTCDate() + 1);

  return date.toISOString().slice(0, 10);
}

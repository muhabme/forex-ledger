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
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";

const UNKNOWN_ID = "6745a1c2e4b0a1b2c3d4e5f6";
const UNREACHABLE = new ServiceUnavailableException(
  "Exchange rates are unavailable right now. Try again later.",
);

describe("PATCH /api/expenses/:id", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let groceries: string;
  let travel: string;
  // Stands in for Frankfurter, so the tests never reach the network.
  const fetchRate = jest.fn<FrankfurterClient["fetchRate"]>();

  // 12.50 EUR on 20 Nov at 53.1234 → 664.04 EGP.
  async function createExpense(): Promise<string> {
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

    fetchRate.mockClear();

    return (response.body as { id: string }).id;
  }

  async function patch(id: string, body: object, status = 200) {
    const response = await request(app.getHttpServer())
      .patch(`/api/expenses/${id}`)
      .send(body)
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

    const categories = connection.collection("categories");

    groceries = String((await categories.findOne({ name: "Groceries" }))?._id);
    travel = String((await categories.findOne({ name: "Travel" }))?._id);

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

  it("changes the category and description without a new rate", async () => {
    const id = await createExpense();

    expect(
      await patch(id, { categoryId: travel, description: "Dinner" }),
    ).toMatchObject({
      id,
      categoryId: travel,
      description: "Dinner",
      rate: "53.1234",
      homeAmount: 66404,
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it("clears the description when it is null", async () => {
    const id = await createExpense();

    expect(await patch(id, { description: null })).toMatchObject({
      description: null,
    });
  });

  it("recalculates the home amount at the same rate when only the amount changes", async () => {
    const id = await createExpense();

    expect(await patch(id, { amount: 2000 })).toMatchObject({
      amount: 2000,
      rate: "53.1234",
      // 20.00 EUR × 53.1234 = 1062.468 EGP → 1062.47
      homeAmount: 106247,
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it("uses the rate of the new date when the date changes", async () => {
    const id = await createExpense();

    fetchRate.mockResolvedValue({ rate: "54.0", date: "2026-11-18" });

    expect(await patch(id, { date: "2026-11-18" })).toMatchObject({
      date: "2026-11-18",
      rate: "54.0",
      rateDate: "2026-11-18",
      // 12.50 EUR × 54.0 = 675.00 EGP
      homeAmount: 67500,
      provisional: false,
    });
    expect(fetchRate).toHaveBeenCalledWith("EUR", "EGP", "2026-11-18");
  });

  it("uses a rate of 1 when the currency changes to the home currency", async () => {
    const id = await createExpense();

    expect(await patch(id, { currency: "EGP", amount: 66404 })).toMatchObject({
      currency: "EGP",
      rate: "1",
      homeAmount: 66404,
    });
    expect(fetchRate).not.toHaveBeenCalled();
  });

  it("falls back to the last saved rate, provisionally, when Frankfurter is unreachable", async () => {
    const id = await createExpense();

    fetchRate.mockRejectedValue(UNREACHABLE);

    // The rate saved for 20 Nov is the last one on or before 25 Nov.
    expect(await patch(id, { date: "2026-11-25" })).toMatchObject({
      date: "2026-11-25",
      rate: "53.1234",
      rateDate: "2026-11-20",
      provisional: true,
    });
  });

  it("responds 503 and changes nothing when no rate is available", async () => {
    const id = await createExpense();

    fetchRate.mockRejectedValue(UNREACHABLE);

    await patch(id, { date: "2026-11-10", description: "Moved" }, 503);

    expect(await connection.collection("expenses").findOne({})).toMatchObject({
      date: new Date("2026-11-20T00:00:00.000Z"),
      description: "Lunch",
    });
  });

  it("changes nothing for an empty body", async () => {
    const id = await createExpense();

    expect(await patch(id, {})).toMatchObject({
      amount: 1250,
      description: "Lunch",
      homeAmount: 66404,
    });
  });

  it("responds 404 for an unknown expense", async () => {
    expect(await patch(UNKNOWN_ID, { amount: 100 }, 404)).toMatchObject({
      message: "Expense not found.",
    });
  });

  it("responds 400 for an id that is not an id", async () => {
    await patch("lunch", { amount: 100 }, 400);
  });

  it.each([
    ["amount is null", { amount: null }, "amount"],
    ["amount is not positive", { amount: 0 }, "amount"],
    ["currency is null", { currency: null }, "currency"],
    ["currency is not supported", { currency: "XYZ" }, "currency"],
    ["date is in the future", { date: "2999-01-01" }, "date"],
    ["categoryId is null", { categoryId: null }, "categoryId"],
    [
      "categoryId belongs to no category",
      { categoryId: UNKNOWN_ID },
      "categoryId",
    ],
    [
      "description is too long",
      { description: "a".repeat(201) },
      "description",
    ],
  ])("responds 400 when %s", async (_case, body, property) => {
    const id = await createExpense();

    const { errors } = (await patch(id, body, 400)) as {
      errors: { property: string }[];
    };

    expect(errors.map((error) => error.property)).toEqual([property]);
  });
});

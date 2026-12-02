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

const RATES: Record<string, string> = {
  "EUR/EGP": "53.0",
  "JPY/EGP": "0.35",
  "EUR/USD": "1.1",
  "JPY/USD": "0.0067",
  "EGP/USD": "0.021",
};
const UNREACHABLE = new ServiceUnavailableException(
  "Exchange rates are unavailable right now. Try again later.",
);

interface Expense {
  amount: number;
  currency: string;
  homeCurrency: string;
  homeAmount: number;
  rate: string;
  provisional: boolean;
}

describe("Changing the home currency", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let groceries: string;
  // Stands in for Frankfurter, so the tests never reach the network.
  const fetchRate = jest.fn<FrankfurterClient["fetchRate"]>();

  async function setHomeCurrency(homeCurrency: string, status = 200) {
    return request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency })
      .expect(status);
  }

  async function post(amount: number, currency: string, date = "2026-11-20") {
    await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ amount, currency, date, categoryId: groceries })
      .expect(201);
  }

  async function expenses(): Promise<Expense[]> {
    const response = await request(app.getHttpServer())
      .get("/api/expenses?month=2026-11")
      .expect(200);

    // Oldest first, to match the order they were added in.
    return (response.body as Expense[]).reverse();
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
      .findOne({ name: "Groceries" });

    groceries = String(category?._id);
  });

  beforeEach(async () => {
    fetchRate.mockReset();
    fetchRate.mockImplementation((base, quote, date) =>
      Promise.resolve({ rate: RATES[`${base}/${quote}`] ?? "1", date }),
    );

    // 12.50 EUR, 1000 JPY and 100.00 EGP, recorded with EGP as home currency.
    await setHomeCurrency("EGP");
    await post(1250, "EUR");
    await post(1000, "JPY");
    await post(10000, "EGP");
    fetchRate.mockClear();
  });

  afterEach(async () => {
    for (const name of ["expenses", "rates", "settings"]) {
      await connection.collection(name).deleteMany({});
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it("converts every expense to the new home currency at the rate of its date", async () => {
    await setHomeCurrency("USD");

    expect(await expenses()).toMatchObject([
      // 12.50 EUR × 1.1 = 13.75 USD
      { amount: 1250, homeCurrency: "USD", homeAmount: 1375, rate: "1.1" },
      // 1000 JPY × 0.0067 = 6.70 USD
      { amount: 1000, homeCurrency: "USD", homeAmount: 670, rate: "0.0067" },
      // 100.00 EGP × 0.021 = 2.10 USD
      { amount: 10000, homeCurrency: "USD", homeAmount: 210, rate: "0.021" },
    ]);
    expect(fetchRate.mock.calls).toEqual([
      ["EUR", "USD", "2026-11-20"],
      ["JPY", "USD", "2026-11-20"],
      ["EGP", "USD", "2026-11-20"],
    ]);
  });

  it("asks Frankfurter once for expenses sharing a currency and date", async () => {
    await post(500, "EUR");
    fetchRate.mockClear();

    await setHomeCurrency("USD");

    expect(
      fetchRate.mock.calls.filter(([base]) => base === "EUR"),
    ).toHaveLength(1);
  });

  it("switches back to an earlier home currency using the rates already saved", async () => {
    await setHomeCurrency("USD");
    fetchRate.mockClear();

    await setHomeCurrency("EGP");

    expect(fetchRate).not.toHaveBeenCalled();
    expect(await expenses()).toMatchObject([
      // 12.50 EUR × 53.0 = 662.50 EGP
      { homeCurrency: "EGP", homeAmount: 66250, rate: "53.0" },
      // 1000 JPY × 0.35 = 350.00 EGP
      { homeCurrency: "EGP", homeAmount: 35000, rate: "0.35" },
      { homeCurrency: "EGP", homeAmount: 10000, rate: "1" },
    ]);
  });

  it("does nothing when the home currency stays the same", async () => {
    await setHomeCurrency("EGP");

    expect(fetchRate).not.toHaveBeenCalled();
  });

  it("uses the last saved rates, provisionally, when Frankfurter is unreachable", async () => {
    const eighteenth = new Date("2026-11-18T00:00:00.000Z");

    await connection.collection("rates").insertMany(
      ["EUR", "JPY", "EGP"].map((base) => ({
        base,
        quote: "USD",
        date: eighteenth,
        rate: RATES[`${base}/USD`],
        rateDate: eighteenth,
      })),
    );
    fetchRate.mockRejectedValue(UNREACHABLE);

    await setHomeCurrency("USD");

    expect(await expenses()).toMatchObject([
      { homeCurrency: "USD", homeAmount: 1375, provisional: true },
      { homeCurrency: "USD", homeAmount: 670, provisional: true },
      { homeCurrency: "USD", homeAmount: 210, provisional: true },
    ]);
  });

  it("responds 503 and changes nothing when a rate is not available at all", async () => {
    fetchRate.mockRejectedValue(UNREACHABLE);

    await setHomeCurrency("USD", 503);

    const settings = await request(app.getHttpServer())
      .get("/api/settings")
      .expect(200);

    expect(settings.body).toEqual({ homeCurrency: "EGP" });
    expect((await expenses()).map(({ homeCurrency }) => homeCurrency)).toEqual([
      "EGP",
      "EGP",
      "EGP",
    ]);
  });
});

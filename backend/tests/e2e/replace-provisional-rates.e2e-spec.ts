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
import { SchedulerRegistry } from "@nestjs/schedule";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import { Types } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";
import { ReplaceProvisionalRatesJob } from "@/modules/expenses/jobs/replace-provisional-rates.job.js";
import { FrankfurterClient } from "@/modules/rates/clients/frankfurter.client.js";

async function waitUntil(isDone: () => Promise<boolean>): Promise<void> {
  const deadline = Date.now() + 5_000;

  while (!(await isDone())) {
    if (Date.now() > deadline) {
      throw new Error("Timed out waiting for the condition");
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

const UNREACHABLE = new ServiceUnavailableException(
  "Exchange rates are unavailable right now. Try again later.",
);

describe("Replacing provisional rates", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let groceries: string;
  // Stands in for Frankfurter, so the tests never reach the network.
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

  async function post(date: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ amount: 1250, currency: "EUR", date, categoryId: groceries })
      .expect(201);

    return (response.body as { id: string }).id;
  }

  async function findExpense(id: string) {
    return connection
      .collection("expenses")
      .findOne({ _id: new Types.ObjectId(id) });
  }

  // A provisional expense on the 20th, using the rate saved for the 18th.
  async function postProvisional(date = "2026-11-20"): Promise<string> {
    fetchRate.mockResolvedValueOnce({ rate: "53.0", date: "2026-11-18" });
    await post("2026-11-18");
    fetchRate.mockRejectedValueOnce(UNREACHABLE);

    return post(date);
  }

  beforeAll(async () => {
    app = await startApp();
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
  });

  afterEach(async () => {
    await connection.collection("expenses").deleteMany({});
    await connection.collection("rates").deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  it("replaces the rate and amount once Frankfurter answers", async () => {
    const id = await postProvisional();

    fetchRate.mockResolvedValue({ rate: "54.0", date: "2026-11-20" });
    await app.get(ReplaceProvisionalRatesJob).run();

    expect(await findExpense(id)).toMatchObject({
      rate: "54.0",
      rateDate: new Date("2026-11-20T00:00:00.000Z"),
      // 12.50 EUR × 54.0 = 675.00 EGP
      homeAmount: 67500,
      provisional: false,
    });
    expect(fetchRate).toHaveBeenLastCalledWith("EUR", "EGP", "2026-11-20");
  });

  it("keeps the expense provisional while Frankfurter is still unreachable", async () => {
    const id = await postProvisional();

    fetchRate.mockRejectedValue(UNREACHABLE);
    await app.get(ReplaceProvisionalRatesJob).run();

    expect(await findExpense(id)).toMatchObject({
      rate: "53.0",
      homeAmount: 66250,
      provisional: true,
    });
  });

  it("leaves an expense with no rate at all provisional and replaces the others", async () => {
    const withoutRate = await postProvisional("2026-11-20");
    fetchRate.mockRejectedValueOnce(UNREACHABLE);
    const withRate = await post("2026-11-21");

    fetchRate.mockImplementation((_base, _quote, date) =>
      date === "2026-11-20"
        ? Promise.reject(
            new UnprocessableEntityException(
              "No exchange rate from EUR to EGP exists for 2026-11-20.",
            ),
          )
        : Promise.resolve({ rate: "54.0", date }),
    );
    await app.get(ReplaceProvisionalRatesJob).run();

    expect(await findExpense(withoutRate)).toMatchObject({ provisional: true });
    expect(await findExpense(withRate)).toMatchObject({
      rate: "54.0",
      provisional: false,
    });
  });

  it("runs every hour", () => {
    const job = app
      .get(SchedulerRegistry)
      .getCronJob("replace-provisional-rates");

    expect(String(job.cronTime.source)).toBe("0 0-23/1 * * *");
  });

  it("runs when the back end starts", async () => {
    const id = await postProvisional();

    fetchRate.mockResolvedValue({ rate: "54.0", date: "2026-11-20" });
    const restarted = await startApp();

    try {
      // The startup run does not hold up startup, so wait for it to finish.
      await waitUntil(
        async () => (await findExpense(id))?.provisional === false,
      );
    } finally {
      await restarted.close();
    }
  });
});

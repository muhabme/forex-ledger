import { afterAll, afterEach, beforeAll, jest } from "@jest/globals";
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

export const UNREACHABLE = new ServiceUnavailableException(
  "Exchange rates are unavailable right now. Try again later.",
);

// Frankfurter answers 0.9 for every pair unless a test says otherwise
const answerRate: FrankfurterClient["fetchRate"] = (_base, _quote, date) =>
  Promise.resolve({ rate: "0.9", date });

async function startApp() {
  const fetchRate = jest.fn(answerRate);
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(FrankfurterClient)
    .useValue({ fetchRate })
    .compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();

  configureApp(app);
  await app.init();

  return {
    app,
    fetchRate,
    db: app.get<Connection>(getConnectionToken()),
    api: () => request(app.getHttpServer()),
  };
}

export type TestApp = Awaited<ReturnType<typeof startApp>>;

// One app per file. Expenses, subscriptions and rates are cleared after each
// test, the home currency stays
export function useTestApp({
  homeCurrency = "EUR",
}: { homeCurrency?: string | null } = {}) {
  const t = {} as TestApp;

  beforeAll(async () => {
    Object.assign(t, await startApp());

    if (homeCurrency !== null) {
      await t.api().put("/api/settings").send({ homeCurrency }).expect(200);
    }
  });

  afterEach(async () => {
    for (const name of ["expenses", "subscriptions", "rates"]) {
      await t.db.collection(name).deleteMany({});
    }

    t.fetchRate.mockReset().mockImplementation(answerRate);
  });

  afterAll(async () => {
    await t.app.close();
  });

  return t;
}

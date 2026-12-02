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
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

const UNKNOWN_ID = "6745a1c2e4b0a1b2c3d4e5f6";

describe("Subscriptions", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let entertainment: string;

  function validSubscription(overrides: object = {}) {
    return {
      name: "Netflix",
      price: 1599,
      currency: "EUR",
      billingCycle: "monthly",
      nextBillingDate: "2026-12-15",
      categoryId: entertainment,
      ...overrides,
    };
  }

  async function create(body: object, status = 201) {
    const response = await request(app.getHttpServer())
      .post("/api/subscriptions")
      .send(body)
      .expect(status);

    return response.body as Record<string, unknown>;
  }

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
      .findOne({ name: "Entertainment" });

    entertainment = String(category?._id);
  });

  afterEach(async () => {
    await connection.collection("subscriptions").deleteMany({});
  });

  afterAll(async () => {
    await app.close();
  });

  describe("POST /api/subscriptions", () => {
    it("responds 201 with the new subscription", async () => {
      expect(await create(validSubscription())).toEqual({
        id: expect.any(String),
        name: "Netflix",
        price: 1599,
        currency: "EUR",
        billingCycle: "monthly",
        nextBillingDate: "2026-12-15",
        categoryId: entertainment,
      });
    });

    it.each(["weekly", "monthly", "yearly"])(
      "accepts the %s billing cycle",
      async (billingCycle) => {
        expect(await create(validSubscription({ billingCycle }))).toMatchObject(
          { billingCycle },
        );
      },
    );

    it("accepts a next billing date in the past, so missed charges can be caught up", async () => {
      expect(
        await create(validSubscription({ nextBillingDate: "2026-01-31" })),
      ).toMatchObject({ nextBillingDate: "2026-01-31" });
    });

    it.each([
      ["name is missing", { name: undefined }, "name"],
      ["name is blank", { name: "  " }, "name"],
      ["name is longer than 100 characters", { name: "a".repeat(101) }, "name"],
      ["price has decimals", { price: 15.99 }, "price"],
      ["price is not positive", { price: 0 }, "price"],
      ["currency is not supported", { currency: "XYZ" }, "currency"],
      ["billingCycle is unknown", { billingCycle: "daily" }, "billingCycle"],
      [
        "nextBillingDate is not YYYY-MM-DD",
        { nextBillingDate: "15/12/2026" },
        "nextBillingDate",
      ],
      [
        "nextBillingDate is not a real day",
        { nextBillingDate: "2026-02-30" },
        "nextBillingDate",
      ],
      ["categoryId is missing", { categoryId: undefined }, "categoryId"],
      [
        "categoryId belongs to no category",
        { categoryId: UNKNOWN_ID },
        "categoryId",
      ],
    ])("responds 400 when %s", async (_case, override, property) => {
      const { errors } = (await create(validSubscription(override), 400)) as {
        errors: { property: string }[];
      };

      expect(errors.map((error) => error.property)).toEqual([property]);
    });
  });

  describe("GET /api/subscriptions", () => {
    it("lists every subscription, the next one due first", async () => {
      await create(
        validSubscription({ name: "Gym", nextBillingDate: "2026-12-20" }),
      );
      await create(
        validSubscription({ name: "Netflix", nextBillingDate: "2026-12-05" }),
      );
      await create(
        validSubscription({ name: "Domain", nextBillingDate: "2027-03-01" }),
      );

      const response = await request(app.getHttpServer())
        .get("/api/subscriptions")
        .expect(200);

      expect(
        (response.body as { name: string }[]).map(({ name }) => name),
      ).toEqual(["Netflix", "Gym", "Domain"]);
    });

    it("returns an empty list when there are none", async () => {
      await request(app.getHttpServer())
        .get("/api/subscriptions")
        .expect(200)
        .expect([]);
    });
  });
});

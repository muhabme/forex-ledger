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

// No home currency is set in this file, so nothing is ever charged and dates
// come back as sent. Charging is tested in charge-subscriptions.e2e-spec.ts
describe("Subscriptions", () => {
  let app: INestApplication<App>;
  let connection: Connection;
  let entertainment: string;
  let subscriptions: string;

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

    const categories = connection.collection("categories");

    entertainment = String(
      (await categories.findOne({ name: "Entertainment" }))?._id,
    );
    subscriptions = String(
      (await categories.findOne({ name: "Subscriptions" }))?._id,
    );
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

    it("accepts a next billing date in the past", async () => {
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

  describe("GET /api/subscriptions/:id", () => {
    it("responds with the subscription, as the list shows it", async () => {
      const created = await create(validSubscription());

      const response = await request(app.getHttpServer())
        .get(`/api/subscriptions/${String(created.id)}`)
        .expect(200);

      expect(response.body).toEqual(created);
    });

    it("responds 404 for an unknown subscription", async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/subscriptions/${UNKNOWN_ID}`)
        .expect(404);

      expect(response.body).toMatchObject({
        message: "Subscription not found.",
      });
    });

    it("responds 400 for an id that is not an id", async () => {
      await request(app.getHttpServer())
        .get("/api/subscriptions/netflix")
        .expect(400);
    });
  });

  describe("PATCH /api/subscriptions/:id", () => {
    async function patch(id: string, body: object, status = 200) {
      const response = await request(app.getHttpServer())
        .patch(`/api/subscriptions/${id}`)
        .send(body)
        .expect(status);

      return response.body as Record<string, unknown>;
    }

    it("changes only the fields sent", async () => {
      const { id } = await create(validSubscription());

      expect(await patch(String(id), { price: 1799 })).toEqual({
        id,
        name: "Netflix",
        price: 1799,
        currency: "EUR",
        billingCycle: "monthly",
        nextBillingDate: "2026-12-15",
        categoryId: entertainment,
      });
    });

    it("changes every field at once", async () => {
      const { id } = await create(validSubscription());

      expect(
        await patch(String(id), {
          name: "  Spotify  ",
          price: 9900,
          currency: "USD",
          billingCycle: "yearly",
          nextBillingDate: "2027-01-10",
          categoryId: subscriptions,
        }),
      ).toEqual({
        id,
        name: "Spotify",
        price: 9900,
        currency: "USD",
        billingCycle: "yearly",
        nextBillingDate: "2027-01-10",
        categoryId: subscriptions,
      });
    });

    // The edit form sends every field, changed or not
    it("keeps the anchor day when the cycle and date are sent unchanged", async () => {
      const { id } = await create(
        validSubscription({ nextBillingDate: "2027-01-31" }),
      );
      const stored = connection.collection("subscriptions");
      const filter = { name: "Netflix" };

      // Where charging the 31st of January leaves it
      await stored.updateOne(filter, {
        $set: { nextBillingDate: new Date("2027-02-28T00:00:00Z") },
      });

      await patch(String(id), {
        price: 1799,
        billingCycle: "monthly",
        nextBillingDate: "2027-02-28",
      });

      expect(await stored.findOne(filter)).toMatchObject({ anchorDay: 31 });
    });

    it("starts a new anchor day from a new date", async () => {
      const { id } = await create(
        validSubscription({ nextBillingDate: "2027-01-31" }),
      );

      await patch(String(id), { nextBillingDate: "2027-02-10" });

      expect(
        await connection
          .collection("subscriptions")
          .findOne({ name: "Netflix" }),
      ).toMatchObject({ anchorDay: 10 });
    });

    it("keeps the change when the subscriptions are listed", async () => {
      const { id } = await create(validSubscription());

      await patch(String(id), { name: "Disney+" });

      const response = await request(app.getHttpServer())
        .get("/api/subscriptions")
        .expect(200);

      expect(response.body).toEqual([
        expect.objectContaining({ id, name: "Disney+" }),
      ]);
    });

    it.each([
      "name",
      "price",
      "currency",
      "billingCycle",
      "nextBillingDate",
      "categoryId",
    ])("responds 400 when %s is null", async (property) => {
      const { id } = await create(validSubscription());
      const { errors } = (await patch(
        String(id),
        { [property]: null },
        400,
      )) as { errors: { property: string }[] };

      expect(errors.map((error) => error.property)).toEqual([property]);
    });

    it("responds 400 when a field is invalid", async () => {
      const { id } = await create(validSubscription());
      const { errors } = (await patch(
        String(id),
        { nextBillingDate: "2026-02-30" },
        400,
      )) as { errors: { property: string }[] };

      expect(errors.map((error) => error.property)).toEqual([
        "nextBillingDate",
      ]);
    });

    it("responds 404 for an unknown subscription", async () => {
      expect(await patch(UNKNOWN_ID, { price: 1799 }, 404)).toMatchObject({
        message: "Subscription not found.",
      });
    });

    it("responds 400 for an id that is not an id", async () => {
      await patch("netflix", { price: 1799 }, 400);
    });
  });

  describe("DELETE /api/subscriptions/:id", () => {
    it("deletes the subscription and nothing else", async () => {
      const { id } = await create(validSubscription({ name: "Netflix" }));

      await create(validSubscription({ name: "Gym" }));

      await request(app.getHttpServer())
        .delete(`/api/subscriptions/${String(id)}`)
        .expect(204)
        .expect("");

      const response = await request(app.getHttpServer())
        .get("/api/subscriptions")
        .expect(200);

      expect(
        (response.body as { name: string }[]).map(({ name }) => name),
      ).toEqual(["Gym"]);
    });

    it("responds 404 for an unknown subscription, or one already deleted", async () => {
      const { id } = await create(validSubscription());

      await request(app.getHttpServer())
        .delete(`/api/subscriptions/${String(id)}`)
        .expect(204);

      const response = await request(app.getHttpServer())
        .delete(`/api/subscriptions/${String(id)}`)
        .expect(404);

      expect(response.body).toMatchObject({
        message: "Subscription not found.",
      });

      await request(app.getHttpServer())
        .delete(`/api/subscriptions/${UNKNOWN_ID}`)
        .expect(404);
    });

    it("responds 400 for an id that is not an id", async () => {
      await request(app.getHttpServer())
        .delete("/api/subscriptions/netflix")
        .expect(400);
    });
  });
});

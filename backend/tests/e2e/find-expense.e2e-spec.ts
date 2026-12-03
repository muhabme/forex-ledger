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

describe("GET /api/expenses/:id", () => {
  let app: INestApplication<App>;
  let groceries: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    const category = await app
      .get<Connection>(getConnectionToken())
      .collection("categories")
      .findOne({ name: "Groceries" });

    groceries = String(category?._id);

    // Expenses in the home currency (EUR) use a rate of 1, so no test here
    // asks Frankfurter for a rate
    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });

  it("responds with the expense, as the list shows it", async () => {
    const created = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({
        amount: 1250,
        currency: "EUR",
        date: "2026-11-20",
        categoryId: groceries,
        description: "Lunch",
      })
      .expect(201);
    const { id } = created.body as { id: string };

    const response = await request(app.getHttpServer())
      .get(`/api/expenses/${id}`)
      .expect(200);

    expect(response.body).toEqual(created.body);
    expect(response.body).toMatchObject({
      id,
      amount: 1250,
      currency: "EUR",
      date: "2026-11-20",
      categoryId: groceries,
      description: "Lunch",
      subscriptionId: null,
      homeCurrency: "EUR",
      homeAmount: 1250,
    });
  });

  it("responds 404 for an unknown expense", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/expenses/${UNKNOWN_ID}`)
      .expect(404);

    expect(response.body).toMatchObject({ message: "Expense not found." });
  });

  it("responds 400 for an id that is not an id", async () => {
    await request(app.getHttpServer()).get("/api/expenses/lunch").expect(400);
  });
});

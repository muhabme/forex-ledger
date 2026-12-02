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

describe("DELETE /api/expenses/:id", () => {
  let app: INestApplication<App>;
  let groceries: string;

  async function createExpense(description: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({
        amount: 500,
        currency: "EUR",
        date: "2026-11-20",
        categoryId: groceries,
        description,
      })
      .expect(201);

    return (response.body as { id: string }).id;
  }

  async function novemberDescriptions(): Promise<string[]> {
    const response = await request(app.getHttpServer())
      .get("/api/expenses?month=2026-11")
      .expect(200);

    return (response.body as { description: string }[]).map(
      ({ description }) => description,
    );
  }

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
    // asks Frankfurter for a rate.
    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });

  it("deletes the expense and nothing else", async () => {
    const lunch = await createExpense("Lunch");

    await createExpense("Dinner");

    await request(app.getHttpServer())
      .delete(`/api/expenses/${lunch}`)
      .expect(204)
      .expect("");

    expect(await novemberDescriptions()).toEqual(["Dinner"]);
  });

  it("responds 404 for an unknown expense, or one already deleted", async () => {
    const id = await createExpense("Coffee");

    await request(app.getHttpServer())
      .delete(`/api/expenses/${id}`)
      .expect(204);

    const response = await request(app.getHttpServer())
      .delete(`/api/expenses/${id}`)
      .expect(404);

    expect(response.body).toMatchObject({ message: "Expense not found." });

    await request(app.getHttpServer())
      .delete(`/api/expenses/${UNKNOWN_ID}`)
      .expect(404);
  });

  it("responds 400 for an id that is not an id", async () => {
    await request(app.getHttpServer())
      .delete("/api/expenses/lunch")
      .expect(400);
  });
});

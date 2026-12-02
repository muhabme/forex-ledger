import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import { Types } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

const UNKNOWN_ID = "6745a1c2e4b0a1b2c3d4e5f6";

describe("Managing categories", () => {
  let app: INestApplication<App>;
  let connection: Connection;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    connection = app.get<Connection>(getConnectionToken());

    // Expenses need a home currency. Creating them in that same currency (EUR)
    // uses a rate of 1, so these tests never ask Frankfurter for a rate.
    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });

  async function createCategory(name: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post("/api/categories")
      .send({ name })
      .expect(201);

    return (response.body as { id: string }).id;
  }

  async function createExpense(categoryId: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({ amount: 500, currency: "EUR", date: "2026-11-20", categoryId })
      .expect(201);

    return (response.body as { id: string }).id;
  }

  async function categoryNames(): Promise<string[]> {
    const response = await request(app.getHttpServer())
      .get("/api/categories")
      .expect(200);

    return (response.body as { name: string }[]).map(({ name }) => name);
  }

  async function categoryOf(expenseId: string): Promise<string> {
    const expense = await connection
      .collection("expenses")
      .findOne({ _id: new Types.ObjectId(expenseId) });

    return String(expense?.category);
  }

  describe("POST /api/categories", () => {
    it("responds 201 with the new category, its name trimmed", async () => {
      const response = await request(app.getHttpServer())
        .post("/api/categories")
        .send({ name: "  Pets  " })
        .expect(201);

      expect(response.body).toEqual({ id: expect.any(String), name: "Pets" });
      expect(await categoryNames()).toContain("Pets");
    });

    it("sorts categories by name regardless of case", async () => {
      await createCategory("books");

      const names = await categoryNames();

      expect(names.indexOf("books")).toBe(names.indexOf("Eating out") - 1);
    });

    it("responds 409 when the name exists in any letter case", async () => {
      const response = await request(app.getHttpServer())
        .post("/api/categories")
        .send({ name: "GROCERIES" })
        .expect(409);

      expect(response.body).toEqual({
        status: 409,
        exception: "CONFLICT_EXCEPTION",
        message: "A category with this name already exists.",
        errors: null,
      });
    });

    it.each([
      ["the name is missing", {}],
      ["the name is blank", { name: "   " }],
      ["the name is not a string", { name: 42 }],
      ["the name is longer than 50 characters", { name: "a".repeat(51) }],
    ])("responds 400 when %s", async (_case, body) => {
      const response = await request(app.getHttpServer())
        .post("/api/categories")
        .send(body)
        .expect(400);
      const { errors } = response.body as { errors: { property: string }[] };

      expect(errors.map(({ property }) => property)).toEqual(["name"]);
    });
  });

  describe("PATCH /api/categories/:id", () => {
    it("renames the category", async () => {
      const id = await createCategory("Gym");

      const response = await request(app.getHttpServer())
        .patch(`/api/categories/${id}`)
        .send({ name: "Fitness" })
        .expect(200);

      expect(response.body).toEqual({ id, name: "Fitness" });
      expect(await categoryNames()).not.toContain("Gym");
    });

    it("responds 409 when another category has the name", async () => {
      const id = await createCategory("Hobbies");

      await request(app.getHttpServer())
        .patch(`/api/categories/${id}`)
        .send({ name: "travel" })
        .expect(409);
    });

    it("responds 404 for an unknown category", async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/categories/${UNKNOWN_ID}`)
        .send({ name: "Anything" })
        .expect(404);

      expect(response.body).toMatchObject({ message: "Category not found." });
    });

    it("responds 400 for an id that is not an id", async () => {
      await request(app.getHttpServer())
        .patch("/api/categories/groceries")
        .send({ name: "Anything" })
        .expect(400);
    });
  });

  describe("DELETE /api/categories/:id", () => {
    it("deletes a category no expense uses", async () => {
      const id = await createCategory("Unused");

      await request(app.getHttpServer())
        .delete(`/api/categories/${id}`)
        .expect(204);

      expect(await categoryNames()).not.toContain("Unused");
    });

    it("responds 409 for a category in use when no replacement is given", async () => {
      const id = await createCategory("Coffee");
      const expenseId = await createExpense(id);

      const response = await request(app.getHttpServer())
        .delete(`/api/categories/${id}`)
        .expect(409);

      expect(response.body).toMatchObject({ exception: "CONFLICT_EXCEPTION" });
      expect(await categoryNames()).toContain("Coffee");
      expect(await categoryOf(expenseId)).toBe(id);
    });

    it("moves its expenses to the replacement, then deletes it", async () => {
      const id = await createCategory("Snacks");
      const replacement = await createCategory("Treats");
      const expenseIds = [await createExpense(id), await createExpense(id)];

      await request(app.getHttpServer())
        .delete(`/api/categories/${id}?moveTo=${replacement}`)
        .expect(204);

      expect(await categoryNames()).not.toContain("Snacks");
      expect(await Promise.all(expenseIds.map(categoryOf))).toEqual([
        replacement,
        replacement,
      ]);
    });

    it("counts a category only subscriptions use as in use, and moves them too", async () => {
      const id = await createCategory("Streaming");
      const replacement = await createCategory("Media");
      const subscription = await request(app.getHttpServer())
        .post("/api/subscriptions")
        .send({
          name: "Netflix",
          price: 1599,
          currency: "EUR",
          billingCycle: "monthly",
          nextBillingDate: "2026-12-15",
          categoryId: id,
        })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/api/categories/${id}`)
        .expect(409);

      await request(app.getHttpServer())
        .delete(`/api/categories/${id}?moveTo=${replacement}`)
        .expect(204);

      const saved = await connection.collection("subscriptions").findOne({
        _id: new Types.ObjectId((subscription.body as { id: string }).id),
      });

      expect(String(saved?.category)).toBe(replacement);
    });

    it.each([
      ["is not an id", "treats"],
      ["is an unknown category", UNKNOWN_ID],
    ])("responds 400 when the replacement %s", async (_case, moveTo) => {
      const id = await createCategory(`Replacement ${moveTo}`);

      const response = await request(app.getHttpServer())
        .delete(`/api/categories/${id}?moveTo=${moveTo}`)
        .expect(400);
      const { errors } = response.body as { errors: { property: string }[] };

      expect(errors.map(({ property }) => property)).toEqual(["moveTo"]);
    });

    it("responds 400 when the replacement is the category itself", async () => {
      const id = await createCategory("Itself");

      await request(app.getHttpServer())
        .delete(`/api/categories/${id}?moveTo=${id}`)
        .expect(400);
    });

    it("responds 404 for an unknown category", async () => {
      await request(app.getHttpServer())
        .delete(`/api/categories/${UNKNOWN_ID}`)
        .expect(404);
    });
  });
});

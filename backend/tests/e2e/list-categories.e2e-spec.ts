import { afterEach, describe, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

const DEFAULT_CATEGORY_NAMES = [
  "Eating out",
  "Entertainment",
  "Groceries",
  "Health",
  "Housing",
  "Other",
  "Shopping",
  "Subscriptions",
  "Transport",
  "Travel",
  "Utilities",
];

async function startApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();

  configureApp(app);
  await app.init();

  return app;
}

describe("GET /api/categories", () => {
  let app: INestApplication<App> | undefined;

  afterEach(async () => {
    await app
      ?.get<Connection>(getConnectionToken())
      .dropCollection("categories");
    await app?.close();
  });

  it("lists the default categories, sorted by name", async () => {
    app = await startApp();

    const response = await request(app.getHttpServer())
      .get("/api/categories")
      .expect(200);
    const categories = response.body as { id: string; name: string }[];

    expect(categories.map(({ name }) => name)).toEqual(DEFAULT_CATEGORY_NAMES);
    expect(categories[0]).toEqual({
      id: expect.any(String),
      name: "Eating out",
    });
  });

  it("adds the defaults only once, however often the app starts", async () => {
    await (await startApp()).close();
    app = await startApp();

    const response = await request(app.getHttpServer())
      .get("/api/categories")
      .expect(200);

    expect(response.body).toHaveLength(DEFAULT_CATEGORY_NAMES.length);
  });

  it("does not add the defaults back once categories exist", async () => {
    app = await startApp();
    const categories = app
      .get<Connection>(getConnectionToken())
      .collection("categories");

    await categories.deleteMany({ name: { $ne: "Other" } });
    await app.close();
    app = await startApp();

    const response = await request(app.getHttpServer())
      .get("/api/categories")
      .expect(200);

    expect(response.body).toEqual([{ id: expect.any(String), name: "Other" }]);
  });
});

import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import type { Connection } from "mongoose";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

// The tests run in order and share the ledger's one settings document.
describe("Settings", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("has no home currency until one is chosen", async () => {
    await request(app.getHttpServer())
      .get("/api/settings")
      .expect(200)
      .expect({ homeCurrency: null });
  });

  it("sets the home currency", async () => {
    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EGP" })
      .expect(200)
      .expect({ homeCurrency: "EGP" });

    await request(app.getHttpServer())
      .get("/api/settings")
      .expect(200)
      .expect({ homeCurrency: "EGP" });
  });

  it("changes the home currency, keeping a single settings document", async () => {
    await request(app.getHttpServer())
      .put("/api/settings")
      .send({ homeCurrency: "EUR" })
      .expect(200)
      .expect({ homeCurrency: "EUR" });

    const documents = await app
      .get<Connection>(getConnectionToken())
      .collection("settings")
      .countDocuments();

    expect(documents).toBe(1);
  });

  it.each([
    ["is missing", {}],
    ["is not supported", { homeCurrency: "XYZ" }],
    ["is lower case", { homeCurrency: "eur" }],
    ["is not a string", { homeCurrency: 978 }],
  ])("responds 400 when the home currency %s", async (_case, body) => {
    const response = await request(app.getHttpServer())
      .put("/api/settings")
      .send(body)
      .expect(400);
    const { errors } = response.body as { errors: { property: string }[] };

    expect(errors.map(({ property }) => property)).toEqual(["homeCurrency"]);
  });
});

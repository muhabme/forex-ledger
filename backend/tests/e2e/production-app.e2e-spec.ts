import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

// The other e2e tests build the app with Test.createTestingModule. main.ts uses
// NestFactory.create, which wraps the app in a proxy that ends the process when
// a lookup fails, so this checks request validation works in that app too.
describe("An app created like main.ts", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    Logger.overrideLogger(false);
    app = await NestFactory.create<INestApplication<App>>(AppModule);
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("validates request bodies", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/expenses")
      .send({})
      .expect(400);

    expect(response.body).toMatchObject({ exception: "VALIDATION_EXCEPTION" });
  });
});

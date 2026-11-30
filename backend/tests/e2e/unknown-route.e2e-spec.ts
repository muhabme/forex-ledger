import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

describe("Unknown API routes", () => {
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

  it("respond 404 in the shared error format", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/unknown")
      .expect(404);

    expect(response.body).toEqual({
      status: 404,
      exception: "NOT_FOUND_EXCEPTION",
      message: "Cannot GET /api/unknown",
      errors: null,
    });
  });
});

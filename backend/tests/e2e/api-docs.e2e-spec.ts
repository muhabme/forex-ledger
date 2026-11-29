import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/bootstrap.js";

describe("API docs", () => {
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

  it("serves the Swagger UI at /api/docs", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/docs")
      .expect(200);

    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.text).toContain("swagger-ui");
  });

  it("serves the OpenAPI document listing every endpoint", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/docs-json")
      .expect(200);
    const document = response.body as {
      info: { title: string };
      paths: Record<string, unknown>;
    };

    expect(document.info.title).toBe("ForexLedger API");
    expect(Object.keys(document.paths).sort()).toEqual([
      "/api/currencies",
      "/api/health",
    ]);
  });
});

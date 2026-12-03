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
      "/api/categories",
      "/api/categories/{id}",
      "/api/currencies",
      "/api/expenses",
      "/api/expenses/{id}",
      "/api/health",
      "/api/settings",
      "/api/subscriptions",
      "/api/subscriptions/{id}",
      "/api/summary",
    ]);
  });

  it("documents every endpoint with a tag, a summary and its responses", async () => {
    const document = await fetchDocument();

    expect(document.paths["/api/health"]?.get).toMatchObject({
      tags: ["Health"],
      summary: "Check the API and its database",
      responses: {
        200: { content: schemaRef("HealthCheckResponse") },
        503: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/currencies"]?.get).toMatchObject({
      tags: ["Currencies"],
      summary: "List the supported currencies",
      responses: {
        200: {
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/CurrencyResponse" },
              },
            },
          },
        },
      },
    });
    expect(document.paths["/api/categories"]?.get).toMatchObject({
      tags: ["Categories"],
      summary: "List the categories",
      responses: {
        200: {
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/CategoryResponse" },
              },
            },
          },
        },
      },
    });
    expect(document.paths["/api/categories"]?.post).toMatchObject({
      tags: ["Categories"],
      summary: "Add a category",
      requestBody: { content: schemaRef("CreateCategoryRequest") },
      responses: {
        201: { content: schemaRef("CategoryResponse") },
        400: { content: schemaRef("ErrorResponse") },
        409: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/categories/{id}"]?.patch).toMatchObject({
      tags: ["Categories"],
      summary: "Rename a category",
      requestBody: { content: schemaRef("UpdateCategoryRequest") },
      responses: {
        200: { content: schemaRef("CategoryResponse") },
        404: { content: schemaRef("ErrorResponse") },
        409: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/categories/{id}"]?.delete).toMatchObject({
      tags: ["Categories"],
      summary: "Delete a category",
      parameters: expect.arrayContaining([
        expect.objectContaining({
          name: "moveTo",
          in: "query",
          required: false,
        }),
      ]),
      responses: {
        204: { description: "The category was deleted." },
        409: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/settings"]?.get).toMatchObject({
      tags: ["Settings"],
      responses: { 200: { content: schemaRef("SettingsResponse") } },
    });
    expect(document.paths["/api/settings"]?.put).toMatchObject({
      tags: ["Settings"],
      requestBody: { content: schemaRef("UpdateSettingsRequest") },
      responses: {
        200: { content: schemaRef("SettingsResponse") },
        400: { content: schemaRef("ErrorResponse") },
        503: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/expenses"]?.get).toMatchObject({
      tags: ["Expenses"],
      summary: "List a month's expenses",
      parameters: expect.arrayContaining([
        expect.objectContaining({ name: "month", in: "query", required: true }),
        expect.objectContaining({
          name: "categoryId",
          in: "query",
          required: false,
        }),
      ]),
      responses: {
        200: {
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/ExpenseResponse" },
              },
            },
          },
        },
        400: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/expenses/{id}"]?.patch).toMatchObject({
      tags: ["Expenses"],
      summary: "Change an expense",
      requestBody: { content: schemaRef("UpdateExpenseRequest") },
      responses: {
        200: { content: schemaRef("ExpenseResponse") },
        400: { content: schemaRef("ErrorResponse") },
        404: { content: schemaRef("ErrorResponse") },
        409: { content: schemaRef("ErrorResponse") },
        503: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/expenses/{id}"]?.delete).toMatchObject({
      tags: ["Expenses"],
      summary: "Delete an expense",
      responses: {
        204: { description: "The expense was deleted." },
        404: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/summary"]?.get).toMatchObject({
      tags: ["Summary"],
      parameters: expect.arrayContaining([
        expect.objectContaining({ name: "month", in: "query", required: true }),
      ]),
      responses: {
        200: { content: schemaRef("SummaryResponse") },
        400: { content: schemaRef("ErrorResponse") },
        409: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/subscriptions"]?.post).toMatchObject({
      tags: ["Subscriptions"],
      requestBody: { content: schemaRef("CreateSubscriptionRequest") },
      responses: {
        201: { content: schemaRef("SubscriptionResponse") },
        400: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/subscriptions"]?.get).toMatchObject({
      tags: ["Subscriptions"],
      responses: {
        200: {
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/SubscriptionResponse" },
              },
            },
          },
        },
      },
    });
    expect(document.paths["/api/subscriptions/{id}"]?.patch).toMatchObject({
      tags: ["Subscriptions"],
      summary: "Change a subscription",
      requestBody: { content: schemaRef("UpdateSubscriptionRequest") },
      responses: {
        200: { content: schemaRef("SubscriptionResponse") },
        400: { content: schemaRef("ErrorResponse") },
        404: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/subscriptions/{id}"]?.delete).toMatchObject({
      tags: ["Subscriptions"],
      summary: "Delete a subscription",
      responses: {
        204: { description: "The subscription was deleted." },
        404: { content: schemaRef("ErrorResponse") },
      },
    });
    expect(document.paths["/api/expenses"]?.post).toMatchObject({
      tags: ["Expenses"],
      summary: "Record an expense",
      requestBody: { content: schemaRef("CreateExpenseRequest") },
      responses: {
        201: { content: schemaRef("ExpenseResponse") },
        400: { content: schemaRef("ErrorResponse") },
      },
    });
  });

  it("describes the request body of each endpoint that takes one", async () => {
    const { components } = await fetchDocument();

    expect(components.schemas.CreateExpenseRequest).toMatchObject({
      required: ["amount", "currency", "date", "categoryId"],
      properties: {
        amount: { type: "number", minimum: 1, example: 1250 },
        currency: { type: "string", example: "EUR" },
        date: { type: "string", format: "date", example: "2026-11-20" },
        categoryId: { type: "string" },
        description: { type: "string", maxLength: 200 },
      },
    });
  });

  it("describes the properties of each response", async () => {
    const { components } = await fetchDocument();

    expect(components.schemas.CurrencyResponse).toMatchObject({
      required: ["code", "name", "decimals"],
      properties: {
        code: { type: "string", example: "EUR" },
        name: { type: "string", example: "Euro" },
        decimals: { type: "number", example: 2, minimum: 0 },
      },
    });
    expect(components.schemas.ExpenseResponse).toMatchObject({
      properties: {
        id: { type: "string" },
        amount: { type: "number", example: 1250 },
        currency: { type: "string", example: "EUR" },
        date: { type: "string", format: "date" },
        categoryId: { type: "string" },
        description: { type: "string", nullable: true },
      },
    });
    expect(components.schemas.HealthCheckResponse).toMatchObject({
      properties: {
        status: { enum: ["ok"] },
        database: { enum: ["up"] },
      },
    });
  });

  interface OpenApiDocument {
    paths: Record<
      string,
      | {
          get?: unknown;
          post?: unknown;
          put?: unknown;
          patch?: unknown;
          delete?: unknown;
        }
      | undefined
    >;
    components: { schemas: Record<string, unknown> };
  }

  async function fetchDocument(): Promise<OpenApiDocument> {
    const response = await request(app.getHttpServer()).get("/api/docs-json");

    return response.body as OpenApiDocument;
  }

  function schemaRef(name: string) {
    return {
      "application/json": {
        schema: { $ref: `#/components/schemas/${name}` },
      },
    };
  }
});

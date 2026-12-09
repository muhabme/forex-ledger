import { describe, it } from "@jest/globals";

import { useTestApp } from "../helpers/app.js";

describe("GET /api/health", () => {
  const t = useTestApp({ homeCurrency: null });

  it("responds 200 when the database is connected", async () => {
    await t
      .api()
      .get("/api/health")
      .expect(200, { status: "ok", database: "up" });
  });
});

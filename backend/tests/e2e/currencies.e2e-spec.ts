import { describe, expect, it } from "@jest/globals";

import { useTestApp } from "../helpers/app.js";

describe("GET /api/currencies", () => {
  const t = useTestApp({ homeCurrency: null });

  it("lists the supported currencies sorted by code", async () => {
    const response = await t.api().get("/api/currencies").expect(200);
    const currencies = response.body as { code: string }[];
    const codes = currencies.map(({ code }) => code);

    expect(codes).toEqual([...codes].sort());
    expect(currencies).toContainEqual({
      code: "EUR",
      name: "Euro",
      decimals: 2,
    });
  });
});

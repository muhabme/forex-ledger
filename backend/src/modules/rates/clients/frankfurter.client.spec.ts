import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";

import { FrankfurterClient } from "./frankfurter.client.js";

function respondWith(response: Response | Error) {
  return jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(() =>
      response instanceof Error
        ? Promise.reject(response)
        : Promise.resolve(response),
    );
}

describe("FrankfurterClient", () => {
  const client = new FrankfurterClient();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("requests the v2 rate for the pair on the date", async () => {
    const fetchMock = respondWith(
      Response.json({
        date: "2026-11-20",
        base: "EUR",
        quote: "EGP",
        rate: 53.1234,
      }),
    );

    await client.fetchRate("EUR", "EGP", "2026-11-20");

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.frankfurter.dev/v2/rate/EUR/EGP?date=2026-11-20",
    );
  });

  it("returns the rate as published and the date it is from", async () => {
    respondWith(
      Response.json({
        date: "2026-11-20",
        base: "EUR",
        quote: "EGP",
        rate: 53.1234,
      }),
    );

    // Asked for a Sunday; Frankfurter answers with Friday's rate.
    await expect(client.fetchRate("EUR", "EGP", "2026-11-22")).resolves.toEqual(
      { rate: "53.1234", date: "2026-11-20" },
    );
  });

  it.each([
    [7.3e-7, "0.00000073"],
    [1.2345e-7, "0.00000012345"],
    [0.00205, "0.00205"],
    [161.47, "161.47"],
    [15000, "15000"],
    [1e21, "1000000000000000000000"],
  ])("writes the rate %d as the plain decimal %s", async (rate, expected) => {
    respondWith(Response.json({ date: "2026-11-20", rate }));

    const { rate: fetched } = await client.fetchRate(
      "EUR",
      "EGP",
      "2026-11-20",
    );

    expect(fetched).toBe(expected);
  });

  it("reports a missing rate as unprocessable", async () => {
    respondWith(Response.json({ message: "No data found" }, { status: 404 }));

    await expect(client.fetchRate("EUR", "EGP", "1990-01-01")).rejects.toThrow(
      new UnprocessableEntityException(
        "No exchange rate from EUR to EGP exists for 1990-01-01.",
      ),
    );
  });

  it.each([
    ["the network fails", new TypeError("fetch failed")],
    ["the request times out", new DOMException("timed out", "TimeoutError")],
    ["Frankfurter has an error", Response.json({}, { status: 503 })],
    ["the rate is missing", Response.json({ date: "2026-11-20" })],
    [
      "the rate is not a number",
      Response.json({ date: "2026-11-20", rate: "1.2" }),
    ],
    ["the date is missing", Response.json({ rate: 1.2 })],
  ])("reports rates as unavailable when %s", async (_case, response) => {
    respondWith(response);

    await expect(client.fetchRate("EUR", "EGP", "2026-11-20")).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});

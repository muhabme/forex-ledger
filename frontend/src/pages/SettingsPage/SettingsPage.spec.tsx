// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SettingsPage } from "./SettingsPage.tsx";

const CURRENCIES = [
  { code: "EUR", name: "Euro", decimals: 2 },
  { code: "USD", name: "US Dollar", decimals: 2 },
];

// Answers the currencies and the settings (EUR), and PUT /api/settings with
// the given response
function stubApi(
  saved: (body: object) => Response = (body) => Response.json(body),
) {
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      return Promise.resolve(saved(JSON.parse(init.body as string) as object));
    }

    return Promise.resolve(
      Response.json(
        url === "/api/currencies" ? CURRENCIES : { homeCurrency: "EUR" },
      ),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function saved(fetch: ReturnType<typeof stubApi>): unknown[] {
  return fetch.mock.calls
    .filter(([, init]) => init?.method === "PUT")
    .map(([, init]) => JSON.parse(init?.body as string) as unknown);
}

function renderPage() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <SettingsPage />
    </QueryClientProvider>,
  );
}

async function choose(code: string) {
  fireEvent.change(await screen.findByLabelText("Home currency"), {
    target: { value: code },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
}

describe("SettingsPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the current home currency", async () => {
    stubApi();

    renderPage();

    expect(
      (await screen.findByLabelText<HTMLSelectElement>("Home currency")).value,
    ).toBe("EUR");
  });

  it("asks before converting, and cancelling changes nothing", async () => {
    const fetch = stubApi();

    renderPage();
    await choose("USD");

    expect(
      screen.getByRole("group", { name: "Convert every expense to USD?" }),
    ).toBeDefined();
    expect(
      screen.getByText(
        "Totals will be shown in US Dollar. You can switch back later.",
      ),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("group")).toBeNull();
    expect(document.activeElement?.textContent).toBe("Save");
    expect(saved(fetch)).toEqual([]);
  });

  it("changes the home currency once confirmed", async () => {
    const fetch = stubApi();

    renderPage();
    await choose("USD");
    fireEvent.click(screen.getByRole("button", { name: "Convert" }));

    expect((await screen.findByRole("status")).textContent).toBe(
      "Home currency changed to USD.",
    );
    expect(screen.queryByRole("group")).toBeNull();
    expect(saved(fetch)).toEqual([{ homeCurrency: "USD" }]);
  });

  it("says so when the currency hasn't changed", async () => {
    const fetch = stubApi();

    renderPage();
    await choose("EUR");

    expect(
      screen.getByText("This is already your home currency."),
    ).toBeDefined();
    expect(screen.queryByRole("group")).toBeNull();
    expect(saved(fetch)).toEqual([]);
  });

  it("shows the back end's message when the rates aren't available", async () => {
    stubApi(() =>
      Response.json(
        {
          status: 503,
          message: "Exchange rates are unavailable right now. Try again later.",
        },
        { status: 503 },
      ),
    );

    renderPage();
    await choose("USD");
    fireEvent.click(screen.getByRole("button", { name: "Convert" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Exchange rates are unavailable right now. Try again later.",
    );
    expect(
      screen.getByRole("group", { name: "Convert every expense to USD?" }),
    ).toBeDefined();
  });
});

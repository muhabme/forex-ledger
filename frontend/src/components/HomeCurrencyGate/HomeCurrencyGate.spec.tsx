// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HomeCurrencyGate } from "./HomeCurrencyGate.tsx";

const CURRENCIES = [
  { code: "EGP", name: "Egyptian Pound", decimals: 2 },
  { code: "EUR", name: "Euro", decimals: 2 },
];

// Answers like the back end: GET /api/settings, GET /api/currencies and
// PUT /api/settings, which echoes the saved settings back
function stubApi({
  homeCurrency,
  saveStatus = 200,
}: {
  homeCurrency: string | null;
  saveStatus?: number;
}) {
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (url === "/api/currencies") {
      return Promise.resolve(Response.json(CURRENCIES));
    }

    if (init?.method === "PUT") {
      return Promise.resolve(
        saveStatus === 200
          ? Response.json(JSON.parse(init.body as string))
          : Response.json({ status: saveStatus }, { status: saveStatus }),
      );
    }

    return Promise.resolve(Response.json({ homeCurrency }));
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function renderGate() {
  render(
    // No retries in tests: a failed request should show its error immediately
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <HomeCurrencyGate>
        <p>The app</p>
      </HomeCurrencyGate>
    </QueryClientProvider>,
  );
}

function puts(fetch: ReturnType<typeof stubApi>) {
  return fetch.mock.calls.filter(([, init]) => init?.method === "PUT");
}

describe("HomeCurrencyGate", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the app when a home currency is already chosen", async () => {
    stubApi({ homeCurrency: "EUR" });

    renderGate();

    expect(await screen.findByText("The app")).toBeDefined();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks for a home currency instead of rendering the app on first run", async () => {
    stubApi({ homeCurrency: null });

    renderGate();

    const dialog = await screen.findByRole("dialog", {
      name: "Choose your home currency",
    });

    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.queryByText("The app")).toBeNull();
  });

  it("saves the chosen currency, then renders the app", async () => {
    const fetch = stubApi({ homeCurrency: null });

    renderGate();
    fireEvent.change(await screen.findByLabelText("Home currency"), {
      target: { value: "EGP" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("The app")).toBeDefined();
    expect(puts(fetch)).toEqual([
      [
        "/api/settings",
        expect.objectContaining({ body: '{"homeCurrency":"EGP"}' }),
      ],
    ]);
  });

  it("asks to choose a currency when Continue is pressed without one", async () => {
    const fetch = stubApi({ homeCurrency: null });

    renderGate();
    await screen.findByLabelText("Home currency");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("Choose a currency.")).toBeDefined();
    expect(puts(fetch)).toEqual([]);
  });

  it("stays on the dialog with an error when saving fails", async () => {
    stubApi({ homeCurrency: null, saveStatus: 503 });

    renderGate();
    fireEvent.change(await screen.findByLabelText("Home currency"), {
      target: { value: "EUR" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not save your home currency. Try again.",
    );
    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.queryByText("The app")).toBeNull();
  });

  it("shows an error when the settings can't be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed")));

    renderGate();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load your settings.",
    );
    expect(screen.queryByText("The app")).toBeNull();
  });
});

// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Summary } from "@/network/services/summary.service.ts";

import { DashboardPage } from "./DashboardPage.tsx";

const CURRENCIES = [{ code: "EUR", name: "Euro", decimals: 2 }];

const NOVEMBER: Summary = {
  month: "2026-11",
  homeCurrency: "EUR",
  total: 16699,
  provisional: false,
  categories: [
    { categoryId: "c1", name: "Groceries", total: 9000, count: 3 },
    { categoryId: "c2", name: "Transport", total: 4300, count: 1 },
  ],
  subscriptions: {
    total: 3399,
    items: [
      { subscriptionId: "s1", name: "Gym", total: 2000, count: 1 },
      { subscriptionId: "s2", name: "Netflix", total: 1399, count: 1 },
    ],
  },
};

function emptyMonth(month: string): Summary {
  return {
    month,
    homeCurrency: "EUR",
    total: 0,
    provisional: false,
    categories: [],
    subscriptions: { total: 0, items: [] },
  };
}

// Answers the currencies and each month's summary, which only has totals in
// November 2026 unless another one is given
function stubApi(november: Summary = NOVEMBER) {
  const fetch = vi.fn((url: string) => {
    if (url === "/api/currencies") {
      return Promise.resolve(Response.json(CURRENCIES));
    }

    const month = new URL(url, "http://localhost").searchParams.get("month");

    return Promise.resolve(
      Response.json(
        month === "2026-11" ? november : emptyMonth(month ?? "2026-11"),
      ),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function renderPage(path = "/?month=2026-11") {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// Each row of a card's list, with its whitespace made plain
async function rows(card: string): Promise<string[]> {
  const list = await screen.findByRole("list", { name: card });

  return within(list)
    .getAllByRole("listitem")
    .map((item) => item.textContent.replace(/\s/gu, " "));
}

describe("DashboardPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the month's total in the home currency", async () => {
    stubApi();

    renderPage();

    expect(await screen.findByText("Spent in November 2026")).toBeDefined();
    expect(screen.getByText("€166.99")).toBeDefined();
  });

  it("totals the categories, with each one's share", async () => {
    stubApi();

    renderPage();

    expect(await rows("By category")).toEqual([
      "Groceries€90.003 expenses · 68%",
      "Transport€43.001 expense · 32%",
    ]);
    expect(
      within(screen.getByRole("region", { name: "By category" })).getByText(
        "€133.00",
      ),
    ).toBeDefined();
  });

  it("shows the subscriptions separately", async () => {
    stubApi();

    renderPage();

    expect(await rows("Subscriptions")).toEqual([
      "Gym€20.001 charge · 59%",
      "Netflix€13.991 charge · 41%",
    ]);
    expect(
      within(screen.getByRole("region", { name: "Subscriptions" })).getByText(
        "€33.99",
      ),
    ).toBeDefined();
  });

  it("warns when the totals use provisional rates", async () => {
    stubApi({ ...NOVEMBER, provisional: true });

    renderPage();

    expect(
      await screen.findByText(
        "Some exchange rates are provisional, so these totals can still change.",
      ),
    ).toBeDefined();
  });

  it("says when a month has nothing to total", async () => {
    stubApi();

    renderPage("/?month=2026-10");

    expect(
      await screen.findByText("No expenses entered in October 2026."),
    ).toBeDefined();
    expect(
      screen.getByText("No subscription charges in October 2026."),
    ).toBeDefined();
  });

  it("moves to the previous month through the URL", async () => {
    const fetch = stubApi();

    renderPage();
    fireEvent.click(
      await screen.findByRole("button", { name: "Previous month" }),
    );

    expect(await screen.findByText("Spent in October 2026")).toBeDefined();
    expect(fetch).toHaveBeenCalledWith(
      "/api/summary?month=2026-10",
      expect.anything(),
    );
  });

  it("links to the month's expenses and to adding one", async () => {
    stubApi();

    renderPage();

    expect(
      (
        await screen.findByRole("link", { name: "See the expenses" })
      ).getAttribute("href"),
    ).toBe("/expenses?month=2026-11");
    expect(
      screen.getByRole("link", { name: "Add expense" }).getAttribute("href"),
    ).toBe("/expenses/new?month=2026-11");
  });

  it("shows an error when the totals can't be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        Promise.resolve(
          url === "/api/currencies"
            ? Response.json(CURRENCIES)
            : new Response(null, { status: 500 }),
        ),
      ),
    );

    renderPage();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load the month's totals.",
    );
  });
});

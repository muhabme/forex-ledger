// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { currentMonth } from "@/lib/month.ts";

import { ExpensesPage } from "./ExpensesPage.tsx";

const CURRENCIES = [
  { code: "EUR", name: "Euro", decimals: 2 },
  { code: "USD", name: "United States Dollar", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", decimals: 0 },
];

const CATEGORIES = [
  { id: "c1", name: "Groceries" },
  { id: "c2", name: "Entertainment" },
];

function expense(overrides: object) {
  return {
    id: "e1",
    amount: 1250,
    currency: "EUR",
    date: "2026-11-20",
    categoryId: "c1",
    description: null,
    subscriptionId: null,
    homeCurrency: "EUR",
    homeAmount: 1250,
    rate: "1",
    rateDate: "2026-11-20",
    provisional: false,
    ...overrides,
  };
}

const NOVEMBER = [
  expense({
    id: "e1",
    amount: 1000,
    currency: "USD",
    date: "2026-11-25",
    description: "Lunch",
    homeAmount: 900,
    provisional: true,
  }),
  expense({
    id: "e2",
    amount: 1599,
    date: "2026-11-15",
    categoryId: "c2",
    description: "Netflix",
    subscriptionId: "s1",
    homeAmount: 1599,
  }),
  expense({ id: "e3", amount: 500, date: "2026-11-03", homeAmount: 500 }),
];

// Answers the currencies, the categories and each month's expenses, which are
// only there for November 2026
function stubApi() {
  const fetch = vi.fn((url: string) => {
    if (url === "/api/currencies") {
      return Promise.resolve(Response.json(CURRENCIES));
    }

    if (url === "/api/categories") {
      return Promise.resolve(Response.json(CATEGORIES));
    }

    return Promise.resolve(
      Response.json(url === "/api/expenses?month=2026-11" ? NOVEMBER : []),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function Location() {
  const { search } = useLocation();

  return <p data-testid="search">{search}</p>;
}

function renderPage(path: string) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/expenses"
            element={
              <>
                <ExpensesPage />
                <Location />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function rows(): Promise<string[]> {
  const list = await screen.findByRole("list", { name: /^Expenses in/ });

  return within(list)
    .getAllByRole("listitem")
    .map((item) => item.textContent.replace(/\s/gu, " "));
}

describe("ExpensesPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("lists the month's expenses with their home amount, and the original when it differs", async () => {
    stubApi();

    renderPage("/expenses?month=2026-11");

    expect(await rows()).toEqual([
      "LunchNov 25·GroceriesProvisional rate€9.00$10.00",
      "NetflixNov 15·EntertainmentSubscription€15.99",
      "GroceriesNov 3·Groceries€5.00",
    ]);
  });

  it("totals the month in the home currency", async () => {
    stubApi();

    renderPage("/expenses?month=2026-11");

    expect(await screen.findByText("3 expenses")).toBeDefined();
    expect(screen.getByText("€29.99")).toBeDefined();
  });

  it("says when a month has no expenses", async () => {
    stubApi();

    renderPage("/expenses?month=2026-10");

    expect(
      await screen.findByText("No expenses in October 2026."),
    ).toBeDefined();
  });

  it("moves to the previous month through the URL", async () => {
    const fetch = stubApi();

    renderPage("/expenses?month=2026-11");
    fireEvent.click(
      await screen.findByRole("button", { name: "Previous month" }),
    );

    expect(
      await screen.findByText("No expenses in October 2026."),
    ).toBeDefined();
    expect(screen.getByTestId("search").textContent).toBe("?month=2026-10");
    expect(fetch).toHaveBeenCalledWith(
      "/api/expenses?month=2026-10",
      expect.anything(),
    );
  });

  it("shows the current month when the URL has none or a broken one", async () => {
    const fetch = stubApi();

    renderPage("/expenses?month=2026-13");

    await screen.findByText(/^No expenses in/);
    expect(fetch).toHaveBeenCalledWith(
      `/api/expenses?month=${currentMonth()}`,
      expect.anything(),
    );
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Next month" })
        .disabled,
    ).toBe(true);
  });

  it("links each expense to its edit page", async () => {
    stubApi();

    renderPage("/expenses?month=2026-11");

    expect(
      (await screen.findByRole("link", { name: "Lunch" })).getAttribute("href"),
    ).toBe("/expenses/e1/edit");
    expect(
      screen.getByRole("link", { name: "Netflix" }).getAttribute("href"),
    ).toBe("/expenses/e2/edit");
  });

  it("links to the add expense page with the month to come back to", async () => {
    stubApi();

    renderPage("/expenses?month=2026-11");

    expect(
      (await screen.findByRole("link", { name: "Add expense" })).getAttribute(
        "href",
      ),
    ).toBe("/expenses/new?month=2026-11");
  });

  it("shows an error when the expenses can't be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        Promise.resolve(
          url.startsWith("/api/expenses")
            ? new Response(null, { status: 500 })
            : Response.json(
                url === "/api/categories" ? CATEGORIES : CURRENCIES,
              ),
        ),
      ),
    );

    renderPage("/expenses?month=2026-11");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load expenses.",
    );
  });
});

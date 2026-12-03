// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Expense } from "@/network/services/expenses.service.ts";

import { EditExpensePage } from "./EditExpensePage.tsx";

const CURRENCIES = [{ code: "EUR", name: "Euro", decimals: 2 }];
const CATEGORIES = [{ id: "c1", name: "Groceries" }];

const LUNCH: Expense = {
  id: "e1",
  amount: 1250,
  currency: "EUR",
  date: "2026-10-20",
  categoryId: "c1",
  description: "Lunch",
  subscriptionId: null,
  homeCurrency: "EUR",
  homeAmount: 1250,
  rate: "1",
  rateDate: "2026-10-20",
  provisional: false,
};

// Answers the currencies, the categories and the expense (or a 404 when it is
// null). PATCH answers with the body it was sent, and DELETE with the response
// given
function stubApi({
  expense = LUNCH,
  deleted = () => new Response(null, { status: 204 }),
}: { expense?: Expense | null; deleted?: () => Response } = {}) {
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (url === "/api/currencies") {
      return Promise.resolve(Response.json(CURRENCIES));
    }

    if (url === "/api/categories") {
      return Promise.resolve(Response.json(CATEGORIES));
    }

    if (init?.method === "PATCH") {
      return Promise.resolve(
        Response.json({ ...LUNCH, ...JSON.parse(init.body as string) }),
      );
    }

    if (init?.method === "DELETE") {
      return Promise.resolve(deleted());
    }

    return Promise.resolve(
      expense === null
        ? Response.json(
            { status: 404, message: "Expense not found." },
            { status: 404 },
          )
        : Response.json(expense),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function requests(fetch: ReturnType<typeof stubApi>, method: string): string[] {
  return fetch.mock.calls
    .filter(([, init]) => (init?.method ?? "GET") === method)
    .map(([url]) => url);
}

function ListPage() {
  const { pathname, search } = useLocation();

  return <p data-testid="list">{pathname + search}</p>;
}

function renderPage(path = "/expenses/e1/edit") {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/expenses" element={<ListPage />} />
          <Route path="/expenses/:id/edit" element={<EditExpensePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function findField(label: string): Promise<HTMLInputElement> {
  return screen.findByLabelText<HTMLInputElement>(label);
}

describe("EditExpensePage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("fills the form with the expense and links back to its month", async () => {
    stubApi();

    renderPage();

    expect((await findField("Amount")).value).toBe("12.50");
    expect((await findField("Description")).value).toBe("Lunch");
    expect(
      screen.getByRole("link", { name: "← Expenses" }).getAttribute("href"),
    ).toBe("/expenses?month=2026-10");
  });

  it("goes to the month of the saved expense", async () => {
    const fetch = stubApi();

    renderPage();
    fireEvent.change(await findField("Date"), {
      target: { value: "2026-09-30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect((await screen.findByTestId("list")).textContent).toBe(
      "/expenses?month=2026-09",
    );
    expect(requests(fetch, "PATCH")).toEqual(["/api/expenses/e1"]);
  });

  it("says when the expense doesn't exist, without asking again", async () => {
    const fetch = stubApi({ expense: null });

    renderPage();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "This expense doesn't exist. It may have been deleted.",
    );
    expect(requests(fetch, "GET")).toEqual(["/api/expenses/e1"]);
  });

  describe("deleting", () => {
    async function startDeleting() {
      fireEvent.click(
        await screen.findByRole("button", { name: "Delete expense" }),
      );
    }

    it("asks first, and cancelling keeps the expense", async () => {
      const fetch = stubApi();

      renderPage();
      await startDeleting();

      expect(
        screen.getByRole("group", { name: "Delete this expense?" }),
      ).toBeDefined();

      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.queryByRole("group")).toBeNull();
      expect(document.activeElement?.textContent).toBe("Delete expense");
      expect(requests(fetch, "DELETE")).toEqual([]);
    });

    it("deletes the expense and goes to its month", async () => {
      const fetch = stubApi();

      renderPage();
      await startDeleting();
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect((await screen.findByTestId("list")).textContent).toBe(
        "/expenses?month=2026-10",
      );
      expect(requests(fetch, "DELETE")).toEqual(["/api/expenses/e1"]);
      // The deleted expense isn't asked for again
      expect(
        requests(fetch, "GET").filter((url) => url === "/api/expenses/e1"),
      ).toHaveLength(1);
    });

    it("warns that a subscription won't charge that day again", async () => {
      stubApi({ expense: { ...LUNCH, subscriptionId: "s1" } });

      renderPage();
      await startDeleting();

      expect(
        screen.getByText(
          "This can't be undone. Its subscription won't charge that day again.",
        ),
      ).toBeDefined();
    });

    it("shows the back end's message when deleting fails", async () => {
      stubApi({
        deleted: () =>
          Response.json(
            { status: 404, message: "Expense not found." },
            { status: 404 },
          ),
      });

      renderPage();
      await startDeleting();
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect((await screen.findByRole("alert")).textContent).toBe(
        "Expense not found.",
      );
    });
  });
});

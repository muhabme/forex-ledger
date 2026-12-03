// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Expense } from "@/network/services/expenses.service.ts";

import { ExpenseForm } from "./ExpenseForm.tsx";

const CURRENCIES = [
  { code: "EUR", name: "Euro", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", decimals: 0 },
  { code: "KWD", name: "Kuwaiti Dinar", decimals: 3 },
];

const CATEGORIES = [
  { id: "c1", name: "Groceries" },
  { id: "c2", name: "Travel" },
];

const LUNCH: Expense = {
  id: "e1",
  amount: 980,
  currency: "JPY",
  date: "2026-11-20",
  categoryId: "c1",
  description: "Lunch",
  subscriptionId: null,
  homeCurrency: "EUR",
  homeAmount: 600,
  rate: "0.0061",
  rateDate: "2026-11-20",
  provisional: false,
};

// Answers GET /api/currencies and GET /api/categories, and a save (POST or
// PATCH) with the given response
function stubApi(
  saved: () => Response = () => Response.json({}, { status: 201 }),
) {
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === "POST" || init?.method === "PATCH") {
      return Promise.resolve(saved());
    }

    return Promise.resolve(
      Response.json(url === "/api/categories" ? CATEGORIES : CURRENCIES),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

// The URL and body of each request with this method
function sent(
  fetch: ReturnType<typeof stubApi>,
  method: string,
): [string, unknown][] {
  return fetch.mock.calls
    .filter(([, init]) => init?.method === method)
    .map(([url, init]) => [url, JSON.parse(init?.body as string) as unknown]);
}

function posted(fetch: ReturnType<typeof stubApi>): unknown[] {
  return sent(fetch, "POST").map(([, body]) => body);
}

function renderForm(props: Parameters<typeof ExpenseForm>[0] = {}) {
  render(
    // No retries in tests: a failed request should show its error immediately
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ExpenseForm {...props} />
    </QueryClientProvider>,
  );
}

async function findField(label: string): Promise<HTMLInputElement> {
  return screen.findByLabelText<HTMLInputElement>(label);
}

async function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(await findField(label), { target: { value } });
  }
}

function save(name = "Save expense") {
  fireEvent.click(screen.getByRole("button", { name }));
}

describe("ExpenseForm", () => {
  beforeEach(() => {
    stubApi();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("offers the currencies from the API in the dropdown", async () => {
    renderForm();

    const currency = await findField("Currency");
    const options = Array.from(
      currency.querySelectorAll("option"),
      (option) => option.textContent,
    );

    expect(options).toEqual([
      "Select a currency",
      "EUR – Euro",
      "JPY – Japanese Yen",
      "KWD – Kuwaiti Dinar",
    ]);
  });

  it("offers the categories from the API in the dropdown", async () => {
    renderForm();

    const category = await findField("Category");
    const options = Array.from(
      category.querySelectorAll("option"),
      (option) => option.textContent,
    );

    expect(options).toEqual(["Select a category", "Groceries", "Travel"]);
  });

  it("starts on today's date and doesn't allow later ones", async () => {
    renderForm();

    const date = await findField("Date");
    const today = new Date().toLocaleDateString("en-CA");

    expect(date.value).toBe(today);
    expect(date.max).toBe(today);
  });

  it("keeps the amount disabled until a currency is chosen", async () => {
    renderForm();

    const amount = await findField("Amount");

    expect(amount.disabled).toBe(true);

    fireEvent.change(await findField("Currency"), { target: { value: "EUR" } });

    expect(amount.disabled).toBe(false);
    expect(amount.placeholder).toBe("0.00");
  });

  it("re-rounds the amount when the currency changes", async () => {
    renderForm();

    const currency = await findField("Currency");
    const amount = await findField("Amount");

    fireEvent.change(currency, { target: { value: "EUR" } });
    fireEvent.change(amount, { target: { value: "12.35" } });
    fireEvent.change(currency, { target: { value: "JPY" } });

    expect(amount.value).toBe("12");
  });

  it("saves the expense in minor units, then clears the amount and description for the next one", async () => {
    const fetch = stubApi();

    renderForm();
    await fill({
      Currency: "EUR",
      Amount: "12.5",
      Date: "2026-11-20",
      Category: "c1",
      Description: "  Lunch  ",
    });
    save();

    expect((await screen.findByRole("status")).textContent).toBe(
      "Expense saved.",
    );
    expect(posted(fetch)).toEqual([
      {
        amount: 1250,
        currency: "EUR",
        date: "2026-11-20",
        categoryId: "c1",
        description: "Lunch",
      },
    ]);
    expect((await findField("Amount")).value).toBe("");
    expect((await findField("Description")).value).toBe("");
    expect((await findField("Currency")).value).toBe("EUR");
    expect((await findField("Date")).value).toBe("2026-11-20");
    expect((await findField("Category")).value).toBe("c1");
  });

  it("leaves a blank description out", async () => {
    const fetch = stubApi();

    renderForm();
    await fill({ Currency: "JPY", Amount: "980", Category: "c2" });
    save();

    await screen.findByRole("status");

    const [body] = posted(fetch);

    expect(body).toMatchObject({ amount: 980, currency: "JPY" });
    expect(body).not.toHaveProperty("description");
  });

  it("points out missing fields instead of saving", async () => {
    const fetch = stubApi();

    renderForm();
    await fill({ Date: "" });
    save();

    expect(await screen.findByText("Choose a currency.")).toBeDefined();
    expect(screen.getByText("Choose a date.")).toBeDefined();
    expect(screen.getByText("Choose a category.")).toBeDefined();
    expect(posted(fetch)).toEqual([]);

    await fill({ Currency: "EUR" });
    save();

    expect(await screen.findByText("Enter an amount.")).toBeDefined();
    expect(screen.queryByText("Choose a currency.")).toBeNull();
  });

  it("shows the back end's validation errors under their fields", async () => {
    stubApi(() =>
      Response.json(
        {
          status: 400,
          exception: "VALIDATION_EXCEPTION",
          message: "The given data was invalid.",
          errors: [
            {
              property: "date",
              constraints: {
                isNotFutureDate: "date must not be in the future",
              },
            },
          ],
        },
        { status: 400 },
      ),
    );

    renderForm();
    await fill({
      Currency: "EUR",
      Amount: "5",
      Date: "2026-11-20",
      Category: "c1",
    });
    save();

    expect(
      await screen.findByText("Date must not be in the future"),
    ).toBeDefined();
    expect((await findField("Date")).getAttribute("aria-invalid")).toBe("true");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the back end's message when saving fails for another reason", async () => {
    stubApi(() =>
      Response.json(
        {
          status: 503,
          exception: "SERVICE_UNAVAILABLE_EXCEPTION",
          message: "Exchange rates are unavailable right now. Try again later.",
          errors: null,
        },
        { status: 503 },
      ),
    );

    renderForm();
    await fill({ Currency: "EUR", Amount: "5", Category: "c1" });
    save();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Exchange rates are unavailable right now. Try again later.",
    );
    expect((await findField("Amount")).value).toBe("5");
  });

  it("shows an error when the currencies cannot be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );
    renderForm();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load currencies.",
    );
  });

  it("shows an error when the categories cannot be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        Promise.resolve(
          url === "/api/categories"
            ? new Response(null, { status: 500 })
            : Response.json(CURRENCIES),
        ),
      ),
    );
    renderForm();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load categories.",
    );
  });
  describe("editing", () => {
    it("starts with the expense's fields", async () => {
      renderForm({ expense: LUNCH });

      expect((await findField("Currency")).value).toBe("JPY");
      expect((await findField("Amount")).value).toBe("980");
      expect((await findField("Date")).value).toBe("2026-11-20");
      expect((await findField("Category")).value).toBe("c1");
      expect((await findField("Description")).value).toBe("Lunch");
      expect(screen.getByRole("form", { name: "Edit expense" })).toBeDefined();
    });

    it("shows the amount with the currency's decimals", async () => {
      renderForm({ expense: { ...LUNCH, amount: 1250, currency: "EUR" } });

      expect((await findField("Amount")).value).toBe("12.50");
    });

    it("saves every field and hands back the saved expense", async () => {
      const saved = { ...LUNCH, amount: 1500 };
      const fetch = stubApi(() => Response.json(saved));
      const onSaved = vi.fn();

      renderForm({ expense: LUNCH, onSaved });
      await fill({ Amount: "1500" });
      save("Save changes");

      await vi.waitFor(() => {
        expect(onSaved).toHaveBeenCalledWith(saved);
      });
      expect(sent(fetch, "PATCH")).toEqual([
        [
          "/api/expenses/e1",
          {
            amount: 1500,
            currency: "JPY",
            date: "2026-11-20",
            categoryId: "c1",
            description: "Lunch",
          },
        ],
      ]);
      expect(screen.queryByRole("status")).toBeNull();
    });

    it("removes a description that was cleared", async () => {
      const fetch = stubApi(() => Response.json(LUNCH));

      renderForm({ expense: LUNCH });
      await fill({ Description: " " });
      save("Save changes");

      await vi.waitFor(() => {
        expect(sent(fetch, "PATCH")).toHaveLength(1);
      });
      expect(sent(fetch, "PATCH")[0]).toEqual([
        "/api/expenses/e1",
        expect.objectContaining({ description: null }),
      ]);
    });

    it("shows the back end's message when the new date clashes", async () => {
      stubApi(() =>
        Response.json(
          {
            status: 409,
            exception: "CONFLICT_EXCEPTION",
            message: "This subscription already has a charge on that day.",
            errors: null,
          },
          { status: 409 },
        ),
      );

      renderForm({ expense: { ...LUNCH, subscriptionId: "s1" } });
      await fill({ Date: "2026-11-21" });
      save("Save changes");

      expect((await screen.findByRole("alert")).textContent).toBe(
        "This subscription already has a charge on that day.",
      );
    });
  });
});

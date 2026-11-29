// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AddExpenseForm } from "./AddExpenseForm.tsx";

const CURRENCIES = [
  { code: "EUR", name: "Euro", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", decimals: 0 },
  { code: "KWD", name: "Kuwaiti Dinar", decimals: 3 },
];

function renderForm() {
  render(
    // No retries in tests: a failed request should show its error immediately.
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AddExpenseForm />
    </QueryClientProvider>,
  );
}

async function findField(label: string): Promise<HTMLInputElement> {
  return screen.findByLabelText<HTMLInputElement>(label);
}

describe("AddExpenseForm", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json(CURRENCIES)),
    );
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
});

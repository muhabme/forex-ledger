// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { fakeApi, renderWithApi } from "@/test/render.tsx";

import { ExpensesPage } from "./ExpensesPage.tsx";

function expense(id: string, fields: object) {
  return {
    id,
    amount: 500,
    currency: "EUR",
    date: "2026-11-03",
    categoryId: "c1",
    description: null,
    subscriptionId: null,
    homeCurrency: "EUR",
    homeAmount: 500,
    rate: "1",
    rateDate: "2026-11-03",
    provisional: false,
    ...fields,
  };
}

describe("ExpensesPage", () => {
  it("lists the month", async () => {
    fakeApi({
      "/api/expenses?month=2026-11": [
        expense("e1", {
          amount: 1000,
          currency: "USD",
          date: "2026-11-25",
          description: "Lunch",
          homeAmount: 900,
        }),
        expense("e2", {}),
      ],
    });

    renderWithApi(<ExpensesPage />, "/expenses?month=2026-11");

    const list = await screen.findByRole("list", { name: /^Expenses in/ });
    const rows = within(list)
      .getAllByRole("listitem")
      .map((row) => row.textContent.replace(/\s/gu, " "));

    expect(rows).toEqual([
      "LunchNov 25-Groceries€9.00$10.00",
      "GroceriesNov 3-Groceries€5.00",
    ]);
  });
});

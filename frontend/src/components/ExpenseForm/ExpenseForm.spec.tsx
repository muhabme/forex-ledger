// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { fakeApi, fill, renderWithApi, sent } from "@/test/render.tsx";

import { ExpenseForm } from "./ExpenseForm.tsx";

describe("ExpenseForm", () => {
  it("saves in minor units and clears the amount and description", async () => {
    const fetch = fakeApi();

    renderWithApi(<ExpenseForm />);
    await fill({
      Currency: "EUR",
      Amount: "12.5",
      Date: "2026-11-20",
      Category: "c1",
      Description: "Lunch",
    });
    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));

    await screen.findByText("Expense saved.");
    expect(sent(fetch)).toEqual([
      {
        amount: 1250,
        currency: "EUR",
        date: "2026-11-20",
        categoryId: "c1",
        description: "Lunch",
      },
    ]);
    expect(screen.getByLabelText<HTMLInputElement>("Amount").value).toBe("");
    expect(screen.getByLabelText<HTMLInputElement>("Description").value).toBe(
      "",
    );
  });
});

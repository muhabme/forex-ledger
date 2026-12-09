// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { fakeApi, renderWithApi } from "@/test/render.tsx";

import { DashboardPage } from "./DashboardPage.tsx";

describe("DashboardPage", () => {
  it("shows each category", async () => {
    fakeApi({
      "/api/summary?month=2026-11": {
        month: "2026-11",
        homeCurrency: "EUR",
        total: 13300,
        provisional: false,
        categories: [
          { categoryId: "c1", name: "Groceries", total: 9000, count: 3 },
          { categoryId: "c2", name: "Transport", total: 4300, count: 1 },
        ],
        subscriptions: { total: 0, items: [] },
      },
    });

    renderWithApi(<DashboardPage />, "/?month=2026-11");

    const list = await screen.findByRole("list", { name: "By category" });
    const rows = within(list)
      .getAllByRole("listitem")
      .map((row) => row.textContent.replace(/\s/gu, " "));

    expect(rows).toEqual([
      "Groceries€90.003 expenses - 68%",
      "Transport€43.001 expense - 32%",
    ]);
  });
});

// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AddSubscriptionPage } from "./AddSubscriptionPage.tsx";

describe("AddSubscriptionPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("goes to the subscriptions once saved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) =>
        Promise.resolve(
          init?.method === "POST"
            ? Response.json({ id: "s1" }, { status: 201 })
            : Response.json(
                url === "/api/categories"
                  ? [{ id: "c1", name: "Health" }]
                  : [{ code: "EUR", name: "Euro", decimals: 2 }],
              ),
        ),
      ),
    );

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={["/subscriptions/new"]}>
          <Routes>
            <Route path="/subscriptions" element={<p>The list</p>} />
            <Route
              path="/subscriptions/new"
              element={<AddSubscriptionPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    for (const [label, value] of Object.entries({
      Name: "Gym",
      Currency: "EUR",
      Price: "20",
      Category: "c1",
    })) {
      fireEvent.change(await screen.findByLabelText(label), {
        target: { value },
      });
    }

    fireEvent.click(screen.getByRole("button", { name: "Save subscription" }));

    expect(await screen.findByText("The list")).toBeDefined();
  });
});

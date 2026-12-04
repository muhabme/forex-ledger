// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Subscription } from "@/network/services/subscriptions.service.ts";

import { SubscriptionsPage } from "./SubscriptionsPage.tsx";

const CURRENCIES = [
  { code: "EUR", name: "Euro", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", decimals: 0 },
];

const CATEGORIES = [
  { id: "c1", name: "Entertainment" },
  { id: "c2", name: "Health" },
];

const SUBSCRIPTIONS: Subscription[] = [
  {
    id: "s1",
    name: "Netflix",
    price: 1599,
    currency: "EUR",
    billingCycle: "monthly",
    nextBillingDate: "2026-12-15",
    categoryId: "c1",
  },
  {
    id: "s2",
    name: "Gym",
    price: 9800,
    currency: "JPY",
    billingCycle: "yearly",
    nextBillingDate: "2027-03-01",
    categoryId: "c2",
  },
];

function stubApi(subscriptions: Subscription[] | Response = SUBSCRIPTIONS) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      if (url === "/api/subscriptions") {
        return Promise.resolve(
          subscriptions instanceof Response
            ? subscriptions
            : Response.json(subscriptions),
        );
      }

      return Promise.resolve(
        Response.json(url === "/api/categories" ? CATEGORIES : CURRENCIES),
      );
    }),
  );
}

function renderPage() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <SubscriptionsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("SubscriptionsPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("lists each subscription with its price, cycle, category and next charge", async () => {
    stubApi();

    renderPage();

    const list = await screen.findByRole("list", {
      name: "Subscriptions, next charge first",
    });

    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent.replace(/\s/gu, " ")),
    ).toEqual([
      "NetflixMonthly · Entertainment€15.99Next Dec 15, 2026",
      "GymYearly · Health¥9,800Next Mar 1, 2027",
    ]);
  });

  it("links each subscription to its edit page", async () => {
    stubApi();

    renderPage();

    expect(
      (await screen.findByRole("link", { name: "Gym" })).getAttribute("href"),
    ).toBe("/subscriptions/s2/edit");
  });

  it("says when there are none yet", async () => {
    stubApi([]);

    renderPage();

    expect(await screen.findByText("No subscriptions yet.")).toBeDefined();
  });

  it("links to the add subscription page", async () => {
    stubApi();

    renderPage();

    expect(
      (
        await screen.findByRole("link", { name: "Add subscription" })
      ).getAttribute("href"),
    ).toBe("/subscriptions/new");
  });

  it("shows an error when the subscriptions can't be loaded", async () => {
    stubApi(new Response(null, { status: 500 }));

    renderPage();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not load subscriptions.",
    );
  });
});

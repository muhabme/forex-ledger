import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { expensesQueryKeys } from "@/network/queries/expenses.ts";
import { summaryQueryKeys } from "@/network/queries/summary.ts";
import type { Subscription } from "@/network/services/subscriptions.service.ts";

import {
  subscriptionsMutationOptions,
  subscriptionsQueryKeys,
} from "./subscriptions.ts";

const NETFLIX: Subscription = {
  id: "s1",
  name: "Netflix",
  price: 1599,
  currency: "EUR",
  billingCycle: "monthly",
  nextBillingDate: "2026-11-15",
  categoryId: "c1",
};

const RELOADED = [
  subscriptionsQueryKeys.list(),
  expensesQueryKeys.lists(),
  summaryQueryKeys.all(),
];

// The query client, and the keys it was asked to reload
function watchedClient() {
  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");

  return {
    queryClient,
    reloaded: () => invalidate.mock.calls.map(([filters]) => filters?.queryKey),
  };
}

describe("subscriptionsMutationOptions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("create reloads the subscriptions, and the months its charges went into", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(NETFLIX))),
    );

    const { queryClient, reloaded } = watchedClient();

    await new MutationObserver(
      queryClient,
      subscriptionsMutationOptions.create(queryClient),
    ).mutate(NETFLIX);

    expect(reloaded()).toEqual(RELOADED);
  });

  it("update keeps the saved subscription and reloads the rest", async () => {
    const saved = { ...NETFLIX, price: 1799 };

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(saved))),
    );

    const { queryClient, reloaded } = watchedClient();

    await new MutationObserver(
      queryClient,
      subscriptionsMutationOptions.update(queryClient, "s1"),
    ).mutate(saved);

    expect(
      queryClient.getQueryData(subscriptionsQueryKeys.detail("s1")),
    ).toEqual(saved);
    expect(reloaded()).toEqual(RELOADED);
  });

  it("delete drops the subscription and reloads the rest", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))),
    );

    const { queryClient, reloaded } = watchedClient();

    queryClient.setQueryData(subscriptionsQueryKeys.detail("s1"), NETFLIX);

    await new MutationObserver(
      queryClient,
      subscriptionsMutationOptions.delete(queryClient, "s1"),
    ).mutate();

    expect(
      queryClient.getQueryCache().find({
        queryKey: subscriptionsQueryKeys.detail("s1"),
      }),
    ).toBeUndefined();
    expect(reloaded()).toEqual(RELOADED);
  });
});

import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { expensesQueryKeys } from "@/network/queries/expenses.ts";
import { summaryQueryKeys } from "@/network/queries/summary.ts";

import {
  subscriptionsMutationOptions,
  subscriptionsQueryKeys,
} from "./subscriptions.ts";

describe("subscriptionsMutationOptions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("create reloads the subscriptions, and the months its charges went into", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json({ id: "s1" }))),
    );

    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await new MutationObserver(
      queryClient,
      subscriptionsMutationOptions.create(queryClient),
    ).mutate({
      name: "Netflix",
      price: 1599,
      currency: "EUR",
      billingCycle: "monthly",
      nextBillingDate: "2026-11-15",
      categoryId: "c1",
    });

    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual(
      [
        subscriptionsQueryKeys.list(),
        expensesQueryKeys.lists(),
        summaryQueryKeys.all(),
      ],
    );
  });
});

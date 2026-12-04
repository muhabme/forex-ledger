import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { summaryQueryKeys } from "@/network/queries/summary.ts";

import { expensesMutationOptions, expensesQueryKeys } from "./expenses.ts";

const REQUEST = {
  amount: 1250,
  currency: "EUR",
  date: "2026-11-20",
  categoryId: "c1",
};

// Runs each mutation against a back end that always succeeds, and returns
// the query keys it reloaded
async function reloadedBy(
  run: (queryClient: QueryClient) => Promise<unknown>,
): Promise<unknown[]> {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(Response.json({ ...REQUEST, id: "e1" }))),
  );

  const queryClient = new QueryClient();
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");

  await run(queryClient);

  return invalidate.mock.calls.map(([filters]) => filters?.queryKey);
}

describe("expensesMutationOptions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const reloaded = [expensesQueryKeys.lists(), summaryQueryKeys.all()];

  it("create reloads every month's list and totals", async () => {
    expect(
      await reloadedBy((queryClient) =>
        new MutationObserver(
          queryClient,
          expensesMutationOptions.create(queryClient),
        ).mutate(REQUEST),
      ),
    ).toEqual(reloaded);
  });

  it("update reloads every month's list and totals", async () => {
    expect(
      await reloadedBy((queryClient) =>
        new MutationObserver(
          queryClient,
          expensesMutationOptions.update(queryClient, "e1"),
        ).mutate(REQUEST),
      ),
    ).toEqual(reloaded);
  });

  it("delete reloads every month's list and totals", async () => {
    expect(
      await reloadedBy((queryClient) =>
        new MutationObserver(
          queryClient,
          expensesMutationOptions.delete(queryClient, "e1"),
        ).mutate(),
      ),
    ).toEqual(reloaded);
  });
});

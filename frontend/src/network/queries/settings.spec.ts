import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { expensesQueryKeys } from "@/network/queries/expenses.ts";
import { summaryQueryKeys } from "@/network/queries/summary.ts";

import { settingsMutationOptions, settingsQueryKeys } from "./settings.ts";

describe("settingsMutationOptions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("update keeps the saved settings and reloads every expense and total", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json({ homeCurrency: "USD" }))),
    );

    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await new MutationObserver(
      queryClient,
      settingsMutationOptions.update(queryClient),
    ).mutate({ homeCurrency: "USD" });

    expect(queryClient.getQueryData(settingsQueryKeys.all())).toEqual({
      homeCurrency: "USD",
    });
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual(
      [expensesQueryKeys.all(), summaryQueryKeys.all()],
    );
  });
});

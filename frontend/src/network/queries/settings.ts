import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { expensesQueryKeys } from "@/network/queries/expenses.ts";
import { summaryQueryKeys } from "@/network/queries/summary.ts";
import {
  fetchSettings,
  updateSettings,
} from "@/network/services/settings.service.ts";

export const settingsQueryKeys = {
  all: () => ["settings"] as const,
};

export const settingsQueryOptions = {
  detail: () =>
    queryOptions({
      queryKey: settingsQueryKeys.all(),
      queryFn: fetchSettings,
    }),
};

export const settingsMutationOptions = {
  // The response is the saved settings, so they aren't asked for again. Every
  // expense and total is converted to the new home currency, so those reload
  update: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: updateSettings,
      onSuccess: (settings) => {
        queryClient.setQueryData(settingsQueryKeys.all(), settings);

        return Promise.all([
          queryClient.invalidateQueries({ queryKey: expensesQueryKeys.all() }),
          queryClient.invalidateQueries({ queryKey: summaryQueryKeys.all() }),
        ]);
      },
    }),
};

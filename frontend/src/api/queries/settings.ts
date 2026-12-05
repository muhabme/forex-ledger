import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { expensesQueryKeys } from "@/api/queries/expenses.ts";
import { subscriptionsQueryKeys } from "@/api/queries/subscriptions.ts";
import { summaryQueryKeys } from "@/api/queries/summary.ts";
import {
  fetchSettings,
  updateSettings,
} from "@/api/services/settings.service.ts";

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
  // Keep the saved settings from the response, and reload everything shown in
  // the home currency
  update: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: updateSettings,
      onSuccess: (settings) => {
        queryClient.setQueryData(settingsQueryKeys.all(), settings);

        return Promise.all([
          queryClient.invalidateQueries({ queryKey: expensesQueryKeys.all() }),
          queryClient.invalidateQueries({ queryKey: summaryQueryKeys.all() }),
          queryClient.invalidateQueries({
            queryKey: subscriptionsQueryKeys.list(),
          }),
        ]);
      },
    }),
};

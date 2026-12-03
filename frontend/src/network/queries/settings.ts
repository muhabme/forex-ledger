import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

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
  // The response is the saved settings, so the cache is updated without a refetch
  update: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: updateSettings,
      onSuccess: (settings) => {
        queryClient.setQueryData(settingsQueryKeys.all(), settings);
      },
    }),
};

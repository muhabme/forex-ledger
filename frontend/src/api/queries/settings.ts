import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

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
  // Keep the saved settings from the response
  update: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: updateSettings,
      onSuccess: (settings) => {
        queryClient.setQueryData(settingsQueryKeys.all(), settings);
      },
    }),
};

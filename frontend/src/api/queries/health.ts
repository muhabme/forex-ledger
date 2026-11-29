import { queryOptions } from "@tanstack/react-query";

import { fetchHealth } from "@/api/services/health.service.ts";

export const healthQueryKeys = {
  all: () => ["health"] as const,
};

export const healthQueryOptions = {
  check: () =>
    queryOptions({
      queryKey: healthQueryKeys.all(),
      queryFn: fetchHealth,
      retry: false,
      // Only checked at startup, a later failure would replace the whole app
      staleTime: Infinity,
    }),
};

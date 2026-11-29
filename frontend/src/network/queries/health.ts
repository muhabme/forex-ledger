import { queryOptions } from "@tanstack/react-query";

import { fetchHealth } from "@/network/services/health.service.ts";

export const healthQueryKeys = {
  all: () => ["health"] as const,
};

export const healthQueryOptions = {
  check: () =>
    queryOptions({
      queryKey: healthQueryKeys.all(),
      queryFn: fetchHealth,
      retry: false,
    }),
};

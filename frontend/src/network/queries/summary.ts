import { queryOptions } from "@tanstack/react-query";

import { fetchSummary } from "@/network/services/summary.service.ts";

export const summaryQueryKeys = {
  all: () => ["summary"] as const,
  month: (month: string) => [...summaryQueryKeys.all(), month] as const,
};

export const summaryQueryOptions = {
  month: (month: string) =>
    queryOptions({
      queryKey: summaryQueryKeys.month(month),
      queryFn: () => fetchSummary(month),
    }),
};

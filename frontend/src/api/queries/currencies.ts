import { queryOptions } from "@tanstack/react-query";

import { fetchCurrencies } from "@/api/services/currencies.service.ts";

export const currenciesQueryKeys = {
  all: () => ["currencies"] as const,
};

export const currenciesQueryOptions = {
  list: () =>
    queryOptions({
      queryKey: currenciesQueryKeys.all(),
      queryFn: fetchCurrencies,
      // Only changes when the currency table is regenerated
      staleTime: Infinity,
    }),
};

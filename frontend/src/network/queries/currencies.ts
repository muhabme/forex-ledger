import { queryOptions } from "@tanstack/react-query";

import { fetchCurrencies } from "@/network/services/currencies.service.ts";

export const currenciesQueryKeys = {
  all: () => ["currencies"] as const,
};

export const currenciesQueryOptions = {
  list: () =>
    queryOptions({
      queryKey: currenciesQueryKeys.all(),
      queryFn: fetchCurrencies,
      // The list only changes when the back end's currency table is regenerated.
      staleTime: Infinity,
    }),
};

import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { reloadMonths } from "@/api/queries/expenses.ts";
import {
  createSubscription,
  fetchSubscriptions,
} from "@/api/services/subscriptions.service.ts";

export const subscriptionsQueryKeys = {
  all: () => ["subscriptions"] as const,
  list: () => [...subscriptionsQueryKeys.all(), "list"] as const,
};

export const subscriptionsQueryOptions = {
  list: () =>
    queryOptions({
      queryKey: subscriptionsQueryKeys.list(),
      queryFn: fetchSubscriptions,
    }),
};

export const subscriptionsMutationOptions = {
  create: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: createSubscription,
      onSuccess: () =>
        Promise.all([
          queryClient.invalidateQueries({
            queryKey: subscriptionsQueryKeys.list(),
          }),
          reloadMonths(queryClient),
        ]),
    }),
};

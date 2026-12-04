import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { reloadMonths } from "@/network/queries/expenses.ts";
import {
  createSubscription,
  fetchSubscriptions,
} from "@/network/services/subscriptions.service.ts";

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
  // Charges it records right away change the months too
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

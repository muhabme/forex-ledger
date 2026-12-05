import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { reloadMonths } from "@/api/queries/expenses.ts";
import { retryUnlessNotFound } from "@/api/queries/retry.ts";
import type {
  CreateSubscriptionRequest,
  Subscription,
} from "@/api/services/subscriptions.service.ts";
import {
  createSubscription,
  deleteSubscription,
  fetchSubscription,
  fetchSubscriptions,
  updateSubscription,
} from "@/api/services/subscriptions.service.ts";

export const subscriptionsQueryKeys = {
  all: () => ["subscriptions"] as const,
  list: () => [...subscriptionsQueryKeys.all(), "list"] as const,
  detail: (id: string) =>
    [...subscriptionsQueryKeys.all(), "detail", id] as const,
};

export const subscriptionsQueryOptions = {
  list: () =>
    queryOptions({
      queryKey: subscriptionsQueryKeys.list(),
      queryFn: fetchSubscriptions,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: subscriptionsQueryKeys.detail(id),
      queryFn: () => fetchSubscription(id),
      retry: retryUnlessNotFound,
    }),
};

// Saving can add charges and rename what the dashboard shows
function reloadAfterChange(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: subscriptionsQueryKeys.list() }),
    reloadMonths(queryClient),
  ]);
}

export const subscriptionsMutationOptions = {
  create: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: createSubscription,
      onSuccess: () => reloadAfterChange(queryClient),
    }),
  update: (queryClient: QueryClient, id: string) =>
    mutationOptions({
      mutationFn: (request: CreateSubscriptionRequest) =>
        updateSubscription(id, request),
      onSuccess: (subscription: Subscription) => {
        queryClient.setQueryData(
          subscriptionsQueryKeys.detail(id),
          subscription,
        );

        return reloadAfterChange(queryClient);
      },
    }),
  // Drop the cached copy, so its edit page says it's gone instead of showing
  // the deleted subscription
  delete: (queryClient: QueryClient, id: string) =>
    mutationOptions({
      mutationFn: () => deleteSubscription(id),
      onSuccess: () => {
        queryClient.removeQueries({
          queryKey: subscriptionsQueryKeys.detail(id),
        });

        return reloadAfterChange(queryClient);
      },
    }),
};

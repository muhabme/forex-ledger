import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { ApiError } from "@/api/client/api-client.ts";
import { summaryQueryKeys } from "@/api/queries/summary.ts";
import type {
  CreateExpenseRequest,
  Expense,
} from "@/api/services/expenses.service.ts";
import {
  createExpense,
  deleteExpense,
  fetchExpense,
  fetchExpenses,
  updateExpense,
} from "@/api/services/expenses.service.ts";

export const expensesQueryKeys = {
  all: () => ["expenses"] as const,
  lists: () => [...expensesQueryKeys.all(), "list"] as const,
  list: (month: string) => [...expensesQueryKeys.lists(), month] as const,
  detail: (id: string) => [...expensesQueryKeys.all(), "detail", id] as const,
};

export const expensesQueryOptions = {
  list: (month: string) =>
    queryOptions({
      queryKey: expensesQueryKeys.list(month),
      queryFn: () => fetchExpenses(month),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: expensesQueryKeys.detail(id),
      queryFn: () => fetchExpense(id),
      // Asking again won't bring back a deleted expense
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status === 404) &&
        failureCount < 3,
    }),
};

// The expense can be in any month
export function reloadMonths(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: expensesQueryKeys.lists() }),
    queryClient.invalidateQueries({ queryKey: summaryQueryKeys.all() }),
  ]);
}

export const expensesMutationOptions = {
  create: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: createExpense,
      onSuccess: () => reloadMonths(queryClient),
    }),
  // Takes the same request as create, so one form can do both. A blank
  // description is sent as null to remove it
  update: (queryClient: QueryClient, id: string) =>
    mutationOptions({
      mutationFn: (request: CreateExpenseRequest) =>
        updateExpense(id, {
          ...request,
          description: request.description ?? null,
        }),
      onSuccess: (expense: Expense) => {
        queryClient.setQueryData(expensesQueryKeys.detail(id), expense);

        return reloadMonths(queryClient);
      },
    }),
  // Drop the cached copy, so its edit page says it's gone instead of showing
  // the deleted expense
  delete: (queryClient: QueryClient, id: string) =>
    mutationOptions({
      mutationFn: () => deleteExpense(id),
      onSuccess: () => {
        queryClient.removeQueries({ queryKey: expensesQueryKeys.detail(id) });

        return reloadMonths(queryClient);
      },
    }),
};

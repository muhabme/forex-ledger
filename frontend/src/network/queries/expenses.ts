import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import {
  createExpense,
  fetchExpenses,
} from "@/network/services/expenses.service.ts";

export const expensesQueryKeys = {
  all: () => ["expenses"] as const,
  list: (month: string) => [...expensesQueryKeys.all(), "list", month] as const,
};

export const expensesQueryOptions = {
  list: (month: string) =>
    queryOptions({
      queryKey: expensesQueryKeys.list(month),
      queryFn: () => fetchExpenses(month),
    }),
};

export const expensesMutationOptions = {
  // Any month's list can include the new expense
  create: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: createExpense,
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: expensesQueryKeys.all() }),
    }),
};

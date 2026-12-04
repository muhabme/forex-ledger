import type { QueryClient } from "@tanstack/react-query";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import {
  createExpense,
  fetchExpenses,
} from "@/api/services/expenses.service.ts";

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
  create: (queryClient: QueryClient) =>
    mutationOptions({
      mutationFn: createExpense,
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: expensesQueryKeys.all() }),
    }),
};

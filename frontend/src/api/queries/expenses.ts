import { mutationOptions } from "@tanstack/react-query";

import { createExpense } from "@/api/services/expenses.service.ts";

export const expensesMutationOptions = {
  create: () => mutationOptions({ mutationFn: createExpense }),
};

import { apiClient } from "@/network/client/api-client.ts";

export interface CreateExpenseRequest {
  // In the currency's minor units, so 1250 is EUR 12.50
  amount: number;
  currency: string;
  // YYYY-MM-DD
  date: string;
  categoryId: string;
  description?: string;
}

export interface Expense {
  id: string;
  amount: number;
  currency: string;
  date: string;
  categoryId: string;
  description: string | null;
  // The subscription whose charge created it, null when entered by hand
  subscriptionId: string | null;
  homeCurrency: string;
  homeAmount: number;
  rate: string;
  rateDate: string;
  provisional: boolean;
}

export async function createExpense(
  request: CreateExpenseRequest,
): Promise<Expense> {
  return (await apiClient.post("/expenses", request)) as Expense;
}

// A month's expenses (YYYY-MM), newest first
export async function fetchExpenses(month: string): Promise<Expense[]> {
  return (await apiClient.get(`/expenses?month=${month}`)) as Expense[];
}

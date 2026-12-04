import { apiClient } from "@/api/client/api-client.ts";

export interface CreateExpenseRequest {
  // Minor units
  amount: number;
  currency: string;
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

export async function fetchExpenses(month: string): Promise<Expense[]> {
  return (await apiClient.get(`/expenses?month=${month}`)) as Expense[];
}

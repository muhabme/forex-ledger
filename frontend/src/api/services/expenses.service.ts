import { apiClient } from "@/api/client/api-client.ts";

export interface CreateExpenseRequest {
  // Minor units
  amount: number;
  currency: string;
  date: string;
  categoryId: string;
  description?: string;
}

export type UpdateExpenseRequest = Omit<CreateExpenseRequest, "description"> & {
  description: string | null;
};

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

export async function fetchExpense(id: string): Promise<Expense> {
  return (await apiClient.get(
    `/expenses/${encodeURIComponent(id)}`,
  )) as Expense;
}

export async function updateExpense(
  id: string,
  request: UpdateExpenseRequest,
): Promise<Expense> {
  return (await apiClient.patch(
    `/expenses/${encodeURIComponent(id)}`,
    request,
  )) as Expense;
}

export async function deleteExpense(id: string): Promise<void> {
  await apiClient.delete(`/expenses/${encodeURIComponent(id)}`);
}

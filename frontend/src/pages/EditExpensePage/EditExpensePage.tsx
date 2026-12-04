import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";

import { BackLink } from "@/components/BackLink/index.ts";
import { ConfirmDelete } from "@/components/ConfirmDelete/index.ts";
import { ExpenseForm } from "@/components/ExpenseForm/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { ApiError } from "@/network/client/api-client.ts";
import {
  expensesMutationOptions,
  expensesQueryOptions,
} from "@/network/queries/expenses.ts";
import type { Expense } from "@/network/services/expenses.service.ts";

// The list of the month the expense is in
function monthListPath(date: string): string {
  return `/expenses?month=${date.slice(0, 7)}`;
}

export function EditExpensePage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const expenseQuery = useQuery(expensesQueryOptions.detail(id));
  const isMissing =
    expenseQuery.error instanceof ApiError && expenseQuery.error.status === 404;

  return (
    <section className="max-w-xl" aria-labelledby="page-title">
      <BackLink
        to={
          expenseQuery.data === undefined
            ? "/expenses"
            : monthListPath(expenseQuery.data.date)
        }
      >
        Expenses
      </BackLink>

      <header className="mt-3 mb-6">
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Edit expense
        </h1>
      </header>

      <QueryState
        query={expenseQuery}
        loading="Loading the expense…"
        error={
          isMissing
            ? "This expense doesn't exist. It may have been deleted."
            : "Could not load the expense."
        }
      >
        {(expense) => (
          <div className="grid gap-6">
            <div className="rounded-control border border-border bg-surface p-5 shadow-card md:p-7">
              <ExpenseForm
                expense={expense}
                onSaved={(saved) => {
                  void navigate(monthListPath(saved.date));
                }}
              />
            </div>

            <DeleteExpense
              expense={expense}
              onDeleted={() => {
                void navigate(monthListPath(expense.date));
              }}
            />
          </div>
        )}
      </QueryState>
    </section>
  );
}

function DeleteExpense({
  expense,
  onDeleted,
}: {
  expense: Expense;
  onDeleted: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation(
    expensesMutationOptions.delete(queryClient, expense.id),
  );

  return (
    <ConfirmDelete
      noun="expense"
      note={
        expense.subscriptionId === null
          ? undefined
          : "Its subscription won't charge that day again."
      }
      mutation={mutation}
      onDeleted={onDeleted}
    />
  );
}

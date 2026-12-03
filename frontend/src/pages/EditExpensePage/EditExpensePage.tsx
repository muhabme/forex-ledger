import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";

import { BackLink } from "@/components/BackLink/index.ts";
import { Button } from "@/components/Button/index.ts";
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

const DANGER_OUTLINE_CLASSES =
  "border border-danger bg-transparent text-danger hover:bg-danger/10";

// Deleting asks first, in place, so a slip doesn't lose the expense
function DeleteExpense({
  expense,
  onDeleted,
}: {
  expense: Expense;
  onDeleted: () => void;
}) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error, reset } = useMutation(
    expensesMutationOptions.delete(queryClient, expense.id),
  );
  const [isConfirming, setIsConfirming] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="grid justify-items-start gap-4">
      <Button
        ref={toggleRef}
        className={DANGER_OUTLINE_CLASSES}
        aria-expanded={isConfirming}
        aria-controls="delete-expense"
        onClick={() => {
          setIsConfirming((current) => !current);
          reset();
        }}
      >
        Delete expense
      </Button>

      {isConfirming ? (
        <div
          id="delete-expense"
          role="group"
          aria-labelledby="delete-expense-question"
          className="w-full rounded-control border border-danger/40 bg-surface p-5"
        >
          <p id="delete-expense-question" className="font-semibold">
            Delete this expense?
          </p>
          <p className="mt-1 text-sm text-muted">
            This can't be undone.
            {expense.subscriptionId === null
              ? null
              : " Its subscription won't charge that day again."}
          </p>

          {error === null ? null : (
            <p role="alert" className="mt-3 text-danger">
              {error instanceof ApiError && error.serverMessage !== undefined
                ? error.serverMessage
                : "Could not delete the expense. Try again."}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              className="bg-danger text-surface hover:bg-danger/90"
              disabled={isPending}
              onClick={() => {
                mutate(undefined, { onSuccess: onDeleted });
              }}
            >
              {isPending ? "Deleting…" : "Delete"}
            </Button>
            <Button
              className="border border-border-strong bg-transparent hover:bg-border/40"
              onClick={() => {
                setIsConfirming(false);
                reset();
                toggleRef.current?.focus();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

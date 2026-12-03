import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";

import { BUTTON_CLASSES } from "@/components/Button/index.ts";
import { MonthSwitcher } from "@/components/MonthSwitcher/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { formatDay, formatMoney } from "@/lib/format.ts";
import { currentMonth, formatMonth, isMonth } from "@/lib/month.ts";
import { categoriesQueryOptions } from "@/network/queries/categories.ts";
import { currenciesQueryOptions } from "@/network/queries/currencies.ts";
import { expensesQueryOptions } from "@/network/queries/expenses.ts";
import type { Category } from "@/network/services/categories.service.ts";
import type { Currency } from "@/network/services/currencies.service.ts";
import type { Expense } from "@/network/services/expenses.service.ts";

export function ExpensesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("month") ?? "";
  // A missing or broken month in the URL shows the current one
  const month = isMonth(requested) ? requested : currentMonth();

  const currenciesQuery = useQuery(currenciesQueryOptions.list());
  const categoriesQuery = useQuery(categoriesQueryOptions.list());
  const expensesQuery = useQuery(expensesQueryOptions.list(month));

  return (
    <section aria-labelledby="page-title">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Expenses
        </h1>
        <Link to={`/expenses/new?month=${month}`} className={BUTTON_CLASSES}>
          Add expense
        </Link>
      </header>

      <div className="mb-6">
        <MonthSwitcher
          month={month}
          onMonthChange={(newMonth) => {
            setSearchParams({ month: newMonth });
          }}
        />
      </div>

      <QueryState
        query={currenciesQuery}
        loading="Loading currencies…"
        error="Could not load currencies."
      >
        {(currencies) => (
          <QueryState
            query={categoriesQuery}
            loading="Loading categories…"
            error="Could not load categories."
          >
            {(categories) => (
              <QueryState
                query={expensesQuery}
                loading="Loading expenses…"
                error="Could not load expenses."
              >
                {(expenses) => (
                  <ExpenseList
                    month={month}
                    expenses={expenses}
                    currencies={currencies}
                    categories={categories}
                  />
                )}
              </QueryState>
            )}
          </QueryState>
        )}
      </QueryState>
    </section>
  );
}

interface ExpenseListProps {
  month: string;
  expenses: Expense[];
  currencies: Currency[];
  categories: Category[];
}

function ExpenseList({
  month,
  expenses,
  currencies,
  categories,
}: ExpenseListProps) {
  const [first] = expenses;

  if (first === undefined) {
    return (
      <p className="rounded-control border border-dashed border-border-strong p-6 text-center text-muted">
        No expenses in {formatMonth(month)}.
      </p>
    );
  }

  // Every currency the API returns is in the list, 2 decimals is a safe fallback
  function currencyOf(code: string): Pick<Currency, "code" | "decimals"> {
    return (
      currencies.find((currency) => currency.code === code) ?? {
        code,
        decimals: 2,
      }
    );
  }

  function categoryName(id: string): string {
    return categories.find((category) => category.id === id)?.name ?? "";
  }

  const homeCurrency = currencyOf(first.homeCurrency);
  const total = expenses.reduce((sum, { homeAmount }) => sum + homeAmount, 0);

  return (
    // grid-cols-1 keeps a long description from stretching the list off screen
    <div className="grid grid-cols-1 gap-4">
      <p className="flex items-baseline justify-between gap-4 rounded-control border border-border bg-surface px-5 py-4 shadow-card">
        <span className="text-muted">
          {expenses.length === 1
            ? "1 expense"
            : `${String(expenses.length)} expenses`}
        </span>
        <span className="font-heading text-2xl font-bold tabular-nums">
          {formatMoney(total, homeCurrency)}
        </span>
      </p>

      <ul
        aria-label={`Expenses in ${formatMonth(month)}`}
        className="divide-y divide-border overflow-hidden rounded-control border border-border bg-surface shadow-card"
      >
        {expenses.map((expense) => (
          <li
            key={expense.id}
            // The title's link covers the whole row, and the row shows its focus
            className="relative flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-background has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-secondary"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold">
                <Link
                  to={`/expenses/${expense.id}/edit`}
                  className="outline-none after:absolute after:inset-0"
                >
                  {expense.description ?? categoryName(expense.categoryId)}
                </Link>
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                <span>{formatDay(expense.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{categoryName(expense.categoryId)}</span>
                {expense.subscriptionId === null ? null : (
                  <Tag>Subscription</Tag>
                )}
                {expense.provisional ? (
                  <Tag title="Frankfurter was unreachable, so an earlier rate is used until it answers">
                    Provisional rate
                  </Tag>
                ) : null}
              </p>
            </div>

            <div className="shrink-0 text-right tabular-nums">
              <p className="font-semibold">
                {formatMoney(expense.homeAmount, homeCurrency)}
              </p>
              {expense.currency === expense.homeCurrency ? null : (
                <p className="mt-0.5 text-sm text-muted">
                  {formatMoney(expense.amount, currencyOf(expense.currency))}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tag({ title, children }: { title?: string; children: string }) {
  return (
    <span
      title={title}
      className="rounded-full bg-accent/40 px-2 py-0.5 text-xs font-semibold text-primary"
    >
      {children}
    </span>
  );
}

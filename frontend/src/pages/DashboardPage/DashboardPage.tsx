import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { currenciesQueryOptions } from "@/api/queries/currencies.ts";
import { summaryQueryOptions } from "@/api/queries/summary.ts";
import type { Currency } from "@/api/services/currencies.service.ts";
import type { Summary } from "@/api/services/summary.service.ts";
import { BUTTON_CLASSES } from "@/components/Button/index.ts";
import { MonthSwitcher } from "@/components/MonthSwitcher/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { findCurrency, formatCount, formatMoney } from "@/lib/format.ts";
import { formatMonth } from "@/lib/month.ts";
import { useMonthParam } from "@/lib/use-month-param.ts";

const CARD_CLASSES =
  "rounded-control border border-border bg-surface shadow-card";

export function DashboardPage() {
  const [month, setMonth] = useMonthParam();

  const currenciesQuery = useQuery(currenciesQueryOptions.list());
  const summaryQuery = useQuery(summaryQueryOptions.month(month));

  return (
    <section aria-labelledby="page-title">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <title>Dashboard - ForexLedger</title>
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Dashboard
        </h1>
        <Link to={`/expenses/new?month=${month}`} className={BUTTON_CLASSES}>
          Add expense
        </Link>
      </header>

      <div className="mb-6">
        <MonthSwitcher month={month} onMonthChange={setMonth} />
      </div>

      <QueryState
        query={currenciesQuery}
        loading="Loading currencies..."
        error="Could not load currencies."
      >
        {(currencies) => (
          <QueryState
            query={summaryQuery}
            loading="Loading the month..."
            error="Could not load the month's totals."
          >
            {(summary) => (
              <MonthSummary summary={summary} currencies={currencies} />
            )}
          </QueryState>
        )}
      </QueryState>
    </section>
  );
}

function MonthSummary({
  summary,
  currencies,
}: {
  summary: Summary;
  currencies: Currency[];
}) {
  const { month, categories, subscriptions } = summary;
  const homeCurrency = findCurrency(currencies, summary.homeCurrency);

  return (
    // grid-cols-1 keeps a long name from stretching the cards off screen
    <div className="grid grid-cols-1 gap-6">
      <div className={`${CARD_CLASSES} px-5 py-4`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-muted">Spent in {formatMonth(month)}</p>
          <p className="font-heading text-[2rem] leading-tight font-bold tabular-nums">
            {formatMoney(summary.total, homeCurrency)}
          </p>
        </div>
        {summary.provisional ? (
          <p className="mt-2 text-sm text-muted">
            Some exchange rates are provisional, so these totals can still
            change.
          </p>
        ) : null}
        <Link
          to={`/expenses?month=${month}`}
          className="mt-3 inline-block text-sm font-semibold text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-secondary"
        >
          See the expenses
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[3fr_2fr]">
        <Totals
          id="categories"
          title="By category"
          total={categories.reduce((sum, { total }) => sum + total, 0)}
          items={categories.map(({ categoryId, ...item }) => ({
            key: categoryId,
            ...item,
          }))}
          noun="expense"
          empty={`No expenses entered in ${formatMonth(month)}.`}
          currency={homeCurrency}
        />
        <Totals
          id="subscriptions"
          title="Subscriptions"
          total={subscriptions.total}
          items={subscriptions.items.map(({ subscriptionId, ...item }) => ({
            key: subscriptionId,
            ...item,
          }))}
          noun="charge"
          empty={`No subscription charges in ${formatMonth(month)}.`}
          currency={homeCurrency}
        />
      </div>
    </div>
  );
}

interface TotalsProps {
  id: string;
  title: string;
  total: number;
  items: { key: string; name: string; total: number; count: number }[];
  noun: string;
  empty: string;
  currency: Pick<Currency, "code" | "decimals">;
}

function Totals({
  id,
  title,
  total,
  items,
  noun,
  empty,
  currency,
}: TotalsProps) {
  const headingId = `${id}-title`;

  return (
    <section aria-labelledby={headingId} className={CARD_CLASSES}>
      <header className="flex items-baseline justify-between gap-4 border-b border-border px-5 py-4">
        <h2 id={headingId} className="text-lg">
          {title}
        </h2>
        <p className="font-semibold tabular-nums">
          {formatMoney(total, currency)}
        </p>
      </header>

      {items.length === 0 ? (
        <p className="px-5 py-6 text-center text-muted">{empty}</p>
      ) : (
        <ul aria-labelledby={headingId} className="grid gap-4 px-5 py-4">
          {items.map((item) => {
            const share = total === 0 ? 0 : (item.total / total) * 100;

            return (
              <li key={item.key}>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="min-w-0 truncate font-semibold">{item.name}</p>
                  <p className="shrink-0 font-semibold tabular-nums">
                    {formatMoney(item.total, currency)}
                  </p>
                </div>
                <p className="mt-0.5 text-sm text-muted">
                  {formatCount(item.count, noun)} - {Math.round(share)}%
                </p>
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-secondary"
                    style={{ width: `${String(share)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

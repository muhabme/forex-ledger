import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { categoriesQueryOptions } from "@/api/queries/categories.ts";
import { currenciesQueryOptions } from "@/api/queries/currencies.ts";
import { subscriptionsQueryOptions } from "@/api/queries/subscriptions.ts";
import type { Category } from "@/api/services/categories.service.ts";
import type { Currency } from "@/api/services/currencies.service.ts";
import type { ListedSubscription } from "@/api/services/subscriptions.service.ts";
import { BUTTON_CLASSES } from "@/components/Button/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { BILLING_CYCLE_LABELS } from "@/lib/billing-cycle.ts";
import { findCurrency, formatDate, formatMoney } from "@/lib/format.ts";

export function SubscriptionsPage() {
  const currenciesQuery = useQuery(currenciesQueryOptions.list());
  const categoriesQuery = useQuery(categoriesQueryOptions.list());
  const subscriptionsQuery = useQuery(subscriptionsQueryOptions.list());

  return (
    <section aria-labelledby="page-title">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <title>Subscriptions - ForexLedger</title>
          <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
            Subscriptions
          </h1>
          <p className="mt-1.5 text-muted">
            Each charge is recorded as an expense on its day.
          </p>
        </div>
        <Link to="/subscriptions/new" className={BUTTON_CLASSES}>
          Add subscription
        </Link>
      </header>

      <QueryState
        query={currenciesQuery}
        loading="Loading currencies..."
        error="Could not load currencies."
      >
        {(currencies) => (
          <QueryState
            query={categoriesQuery}
            loading="Loading categories..."
            error="Could not load categories."
          >
            {(categories) => (
              <QueryState
                query={subscriptionsQuery}
                loading="Loading subscriptions..."
                error="Could not load subscriptions."
              >
                {(subscriptions) => (
                  <SubscriptionList
                    subscriptions={subscriptions}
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

interface SubscriptionListProps {
  subscriptions: ListedSubscription[];
  currencies: Currency[];
  categories: Category[];
}

function SubscriptionList({
  subscriptions,
  currencies,
  categories,
}: SubscriptionListProps) {
  if (subscriptions.length === 0) {
    return (
      <p className="rounded-control border border-dashed border-border-strong p-6 text-center text-muted">
        No subscriptions yet.
      </p>
    );
  }

  return (
    <ul
      aria-label="Subscriptions"
      className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-control border border-border bg-surface shadow-card"
    >
      {subscriptions.map((subscription) => (
        <li
          key={subscription.id}
          className="relative flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-background has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-secondary"
        >
          <div className="min-w-0">
            <p className="truncate font-semibold">
              <Link
                to={`/subscriptions/${subscription.id}/edit`}
                className="outline-none after:absolute after:inset-0"
              >
                {subscription.name}
              </Link>
            </p>
            <p className="mt-0.5 text-sm text-muted">
              {BILLING_CYCLE_LABELS[subscription.billingCycle]} -{" "}
              {categories.find(({ id }) => id === subscription.categoryId)
                ?.name ?? ""}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p className="font-semibold tabular-nums">
              {formatMoney(
                subscription.price,
                findCurrency(currencies, subscription.currency),
              )}
            </p>
            {subscription.estimate === null ||
            subscription.estimate.homeCurrency ===
              subscription.currency ? null : (
              <p className="mt-0.5 text-sm text-muted tabular-nums">
                about{" "}
                {formatMoney(
                  subscription.estimate.amount,
                  findCurrency(currencies, subscription.estimate.homeCurrency),
                )}
                {subscription.estimate.provisional ? ", older rate" : ""}
              </p>
            )}
            <p className="mt-0.5 text-sm text-muted">
              Next {formatDate(subscription.nextBillingDate)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

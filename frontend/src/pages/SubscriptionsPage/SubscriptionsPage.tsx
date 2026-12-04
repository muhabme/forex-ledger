import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { BUTTON_CLASSES } from "@/components/Button/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { BILLING_CYCLE_LABELS } from "@/lib/billing-cycle.ts";
import { findCurrency, formatDate, formatMoney } from "@/lib/format.ts";
import { categoriesQueryOptions } from "@/network/queries/categories.ts";
import { currenciesQueryOptions } from "@/network/queries/currencies.ts";
import { subscriptionsQueryOptions } from "@/network/queries/subscriptions.ts";
import type { Category } from "@/network/services/categories.service.ts";
import type { Currency } from "@/network/services/currencies.service.ts";
import type { Subscription } from "@/network/services/subscriptions.service.ts";

export function SubscriptionsPage() {
  const currenciesQuery = useQuery(currenciesQueryOptions.list());
  const categoriesQuery = useQuery(categoriesQueryOptions.list());
  const subscriptionsQuery = useQuery(subscriptionsQueryOptions.list());

  return (
    <section aria-labelledby="page-title">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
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
                query={subscriptionsQuery}
                loading="Loading subscriptions…"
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
  subscriptions: Subscription[];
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
      aria-label="Subscriptions, next charge first"
      // grid-cols-1 keeps a long name from stretching the list off screen
      className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-control border border-border bg-surface shadow-card"
    >
      {subscriptions.map((subscription) => (
        <li
          key={subscription.id}
          // The name's link covers the whole row, and the row shows its focus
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
              {BILLING_CYCLE_LABELS[subscription.billingCycle]} ·{" "}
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
            <p className="mt-0.5 text-sm text-muted">
              Next {formatDate(subscription.nextBillingDate)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useId, useState } from "react";

import { Button } from "@/components/Button/index.ts";
import { Logo } from "@/components/Logo/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { Select } from "@/components/Select/index.ts";
import { currenciesQueryOptions } from "@/network/queries/currencies.ts";
import {
  settingsMutationOptions,
  settingsQueryOptions,
} from "@/network/queries/settings.ts";
import type { Currency } from "@/network/services/currencies.service.ts";

// Renders the app once a home currency is chosen. On first run it asks for one
// instead, since every amount is converted to it
export function HomeCurrencyGate({ children }: { children: ReactNode }) {
  const settingsQuery = useQuery(settingsQueryOptions.detail());

  return (
    <QueryState
      query={settingsQuery}
      loading="Loading your settings…"
      error="Could not load your settings."
    >
      {({ homeCurrency }) =>
        homeCurrency === null ? <HomeCurrencyDialog /> : children
      }
    </QueryState>
  );
}

function HomeCurrencyDialog() {
  const titleId = useId();
  const descriptionId = useId();
  const currenciesQuery = useQuery(currenciesQueryOptions.list());

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md rounded-control border border-border bg-surface p-6 shadow-card md:p-8"
      >
        <Logo className="size-10" />
        <h1 id={titleId} className="mt-5 text-2xl">
          Choose your home currency
        </h1>
        <p id={descriptionId} className="mt-1.5 mb-6 text-muted">
          Every expense and subscription is converted to it, so your totals add
          up in one currency. You can change it later.
        </p>

        <QueryState
          query={currenciesQuery}
          loading="Loading currencies…"
          error="Could not load currencies."
        >
          {(currencies) => <HomeCurrencyForm currencies={currencies} />}
        </QueryState>
      </section>
    </div>
  );
}

function HomeCurrencyForm({ currencies }: { currencies: Currency[] }) {
  const queryClient = useQueryClient();
  const { mutate, isPending, isError } = useMutation(
    settingsMutationOptions.update(queryClient),
  );
  const [homeCurrency, setHomeCurrency] = useState("");
  const [isMissing, setIsMissing] = useState(false);

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        if (homeCurrency === "") {
          setIsMissing(true);

          return;
        }

        mutate({ homeCurrency });
      }}
    >
      <Select
        label="Home currency"
        placeholder="Select a currency"
        options={currencies.map(({ code, name }) => ({
          value: code,
          label: `${code} – ${name}`,
        }))}
        value={homeCurrency}
        error={isMissing ? "Choose a currency." : undefined}
        onChange={(event) => {
          setHomeCurrency(event.target.value);
          setIsMissing(false);
        }}
      />

      {isError ? (
        <p role="alert" className="text-danger">
          Could not save your home currency. Try again.
        </p>
      ) : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useState } from "react";

import { currenciesQueryOptions } from "@/api/queries/currencies.ts";
import {
  settingsMutationOptions,
  settingsQueryOptions,
} from "@/api/queries/settings.ts";
import type { Currency } from "@/api/services/currencies.service.ts";
import { Button } from "@/components/Button/index.ts";
import { Logo } from "@/components/Logo/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { Select } from "@/components/Select/index.ts";
import { useFocusFirstError } from "@/lib/use-focus-first-error.ts";

export function HomeCurrencyGate({ children }: { children: ReactNode }) {
  const settingsQuery = useQuery(settingsQueryOptions.detail());

  if (settingsQuery.data !== undefined) {
    return settingsQuery.data.homeCurrency === null ? (
      <HomeCurrencyPrompt />
    ) : (
      children
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
      {settingsQuery.isError ? (
        <>
          <p role="alert" className="text-danger">
            Could not load the settings.
          </p>
          <Button
            disabled={settingsQuery.isFetching}
            onClick={() => {
              void settingsQuery.refetch();
            }}
          >
            Try again
          </Button>
        </>
      ) : (
        <p className="text-muted">Loading settings...</p>
      )}
    </div>
  );
}

function HomeCurrencyPrompt() {
  const currenciesQuery = useQuery(currenciesQueryOptions.list());

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <section
        aria-labelledby="page-title"
        className="w-full max-w-md rounded-control border border-border bg-surface p-6 shadow-card md:p-8"
      >
        <Logo className="size-10" />
        <h1 id="page-title" className="mt-5 text-2xl">
          Choose a home currency
        </h1>
        <p className="mt-1.5 mb-6 text-muted">
          All totals are shown in this currency, subscription charges included.
          It can be changed later in Settings.
        </p>

        <QueryState
          query={currenciesQuery}
          loading="Loading currencies..."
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
  const { formRef, focusFirstError } = useFocusFirstError();

  return (
    <form
      ref={formRef}
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        if (homeCurrency === "") {
          setIsMissing(true);
          focusFirstError();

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
          label: `${code} - ${name}`,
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
          Could not save the home currency. Try again.
        </p>
      ) : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Continue"}
      </Button>
    </form>
  );
}

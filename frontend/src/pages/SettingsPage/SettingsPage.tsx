import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { ApiError } from "@/api/client/api-client.ts";
import { currenciesQueryOptions } from "@/api/queries/currencies.ts";
import {
  settingsMutationOptions,
  settingsQueryOptions,
} from "@/api/queries/settings.ts";
import type { Currency } from "@/api/services/currencies.service.ts";
import { Button } from "@/components/Button/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { Select } from "@/components/Select/index.ts";
import { useFocusFirstError } from "@/lib/use-focus-first-error.ts";

export function SettingsPage() {
  const settingsQuery = useQuery(settingsQueryOptions.detail());
  const currenciesQuery = useQuery(currenciesQueryOptions.list());

  return (
    <section className="max-w-xl" aria-labelledby="page-title">
      <header className="mb-6">
        <title>Settings - ForexLedger</title>
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Settings
        </h1>
      </header>

      <div className="rounded-control border border-border bg-surface p-5 shadow-card md:p-7">
        <QueryState
          query={currenciesQuery}
          loading="Loading currencies..."
          error="Could not load currencies."
        >
          {(currencies) => (
            <QueryState
              query={settingsQuery}
              loading="Loading settings..."
              error="Could not load the settings."
            >
              {({ homeCurrency }) => (
                <HomeCurrencySetting
                  currencies={currencies}
                  current={homeCurrency ?? ""}
                />
              )}
            </QueryState>
          )}
        </QueryState>
      </div>
    </section>
  );
}

function HomeCurrencySetting({
  currencies,
  current,
}: {
  currencies: Currency[];
  current: string;
}) {
  const queryClient = useQueryClient();
  const { mutate, isPending, isSuccess, error, reset } = useMutation(
    settingsMutationOptions.update(queryClient),
  );
  const [selected, setSelected] = useState(current);
  const [isUnchanged, setIsUnchanged] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const saveRef = useRef<HTMLButtonElement>(null);
  const { formRef, focusFirstError } = useFocusFirstError();

  const selectedName =
    currencies.find(({ code }) => code === selected)?.name ?? selected;

  return (
    <div className="grid gap-5">
      <form
        ref={formRef}
        className="grid gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();

          if (selected === current) {
            setIsUnchanged(true);
            focusFirstError();

            return;
          }

          setIsConfirming(true);
        }}
      >
        <Select
          label="Home currency"
          hint="All expenses and subscription charges are shown in this currency."
          options={currencies.map(({ code, name }) => ({
            value: code,
            label: `${code} - ${name}`,
          }))}
          value={selected}
          error={isUnchanged ? "This is already the home currency." : undefined}
          onChange={(event) => {
            setSelected(event.target.value);
            setIsUnchanged(false);
            setIsConfirming(false);
            reset();
          }}
        />

        {/* Always there, screen readers can miss a status added with its text */}
        <p role="status" className="font-semibold text-secondary empty:sr-only">
          {isSuccess && !isConfirming
            ? `Home currency changed to ${current}.`
            : null}
        </p>

        <Button ref={saveRef} type="submit" className="justify-self-start">
          Save
        </Button>
      </form>

      {isConfirming ? (
        <div
          role="group"
          aria-labelledby="change-home-currency-question"
          className="rounded-control border border-border-strong bg-background p-5"
        >
          <p id="change-home-currency-question" className="font-semibold">
            Convert every expense to {selected}?
          </p>
          <p className="mt-1 text-sm text-muted">
            Totals will be shown in {selectedName}. Switching back is possible
            at any time.
          </p>

          {error === null ? null : (
            <p role="alert" className="mt-3 text-danger">
              {error instanceof ApiError && error.serverMessage !== undefined
                ? error.serverMessage
                : "Could not change the home currency. Try again."}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              disabled={isPending}
              onClick={() => {
                mutate(
                  { homeCurrency: selected },
                  {
                    onSuccess: () => {
                      setIsConfirming(false);
                      saveRef.current?.focus();
                    },
                  },
                );
              }}
            >
              {isPending ? "Converting..." : "Convert"}
            </Button>
            <Button
              className="border border-border-strong bg-transparent hover:bg-border/40"
              onClick={() => {
                setIsConfirming(false);
                reset();
                saveRef.current?.focus();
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

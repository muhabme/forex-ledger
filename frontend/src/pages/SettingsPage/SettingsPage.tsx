import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { Button } from "@/components/Button/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { Select } from "@/components/Select/index.ts";
import { ApiError } from "@/network/client/api-client.ts";
import { currenciesQueryOptions } from "@/network/queries/currencies.ts";
import {
  settingsMutationOptions,
  settingsQueryOptions,
} from "@/network/queries/settings.ts";
import type { Currency } from "@/network/services/currencies.service.ts";

export function SettingsPage() {
  const settingsQuery = useQuery(settingsQueryOptions.detail());
  const currenciesQuery = useQuery(currenciesQueryOptions.list());

  return (
    <section className="max-w-xl" aria-labelledby="page-title">
      <header className="mb-6">
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Settings
        </h1>
      </header>

      <div className="rounded-control border border-border bg-surface p-5 shadow-card md:p-7">
        <QueryState
          query={currenciesQuery}
          loading="Loading currencies…"
          error="Could not load currencies."
        >
          {(currencies) => (
            <QueryState
              query={settingsQuery}
              loading="Loading your settings…"
              error="Could not load your settings."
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

// Converting every expense is a big change, so saving asks first, in place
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

  const selectedName =
    currencies.find(({ code }) => code === selected)?.name ?? selected;

  return (
    <div className="grid gap-5">
      <form
        className="grid gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();

          if (selected === current) {
            setIsUnchanged(true);

            return;
          }

          setIsConfirming(true);
        }}
      >
        <Select
          label="Home currency"
          hint="Every expense and subscription charge is converted to it, at the rate of its own date."
          options={currencies.map(({ code, name }) => ({
            value: code,
            label: `${code} – ${name}`,
          }))}
          value={selected}
          error={
            isUnchanged ? "This is already your home currency." : undefined
          }
          onChange={(event) => {
            setSelected(event.target.value);
            setIsUnchanged(false);
            setIsConfirming(false);
            reset();
          }}
        />

        {isSuccess && !isConfirming ? (
          <p role="status" className="font-semibold text-secondary">
            Home currency changed to {current}.
          </p>
        ) : null}

        <Button
          ref={saveRef}
          type="submit"
          className="justify-self-start"
          aria-expanded={isConfirming}
          aria-controls="change-home-currency"
        >
          Save
        </Button>
      </form>

      {isConfirming ? (
        <div
          id="change-home-currency"
          role="group"
          aria-labelledby="change-home-currency-question"
          className="rounded-control border border-border-strong bg-background p-5"
        >
          <p id="change-home-currency-question" className="font-semibold">
            Convert every expense to {selected}?
          </p>
          <p className="mt-1 text-sm text-muted">
            Totals will be shown in {selectedName}. You can switch back later.
          </p>

          {error === null ? null : (
            <p role="alert" className="mt-3 text-danger">
              {error instanceof ApiError && error.serverMessage !== undefined
                ? error.serverMessage
                : "Could not change your home currency. Try again."}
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
                    },
                  },
                );
              }}
            >
              {isPending ? "Converting…" : "Convert"}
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

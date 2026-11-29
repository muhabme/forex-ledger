import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { AmountInput } from "@/components/AmountInput/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { Select } from "@/components/Select/index.ts";
import { roundAmount } from "@/lib/round-amount.ts";
import { currenciesQueryOptions } from "@/network/queries/currencies.ts";
import type { Currency } from "@/network/services/currencies.service.ts";

export function AddExpenseForm() {
  const currenciesQuery = useQuery(currenciesQueryOptions.list());

  return (
    <QueryState
      query={currenciesQuery}
      loading="Loading currencies…"
      error="Could not load currencies."
    >
      {(currencies) => <ExpenseFields currencies={currencies} />}
    </QueryState>
  );
}

function ExpenseFields({ currencies }: { currencies: Currency[] }) {
  const [currencyCode, setCurrencyCode] = useState("");
  const [amount, setAmount] = useState("");

  const currency = currencies.find(({ code }) => code === currencyCode);

  function selectCurrency(code: string) {
    setCurrencyCode(code);

    // Re-round for the new currency, e.g. "12.35" EUR becomes "12" JPY.
    const newCurrency = currencies.find((option) => option.code === code);

    if (newCurrency !== undefined) {
      setAmount((current) => roundAmount(current, newCurrency.decimals));
    }
  }

  return (
    <form
      aria-label="Add expense"
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <Select
        label="Currency"
        placeholder="Select a currency"
        options={currencies.map(({ code, name }) => ({
          value: code,
          label: `${code} – ${name}`,
        }))}
        value={currencyCode}
        onChange={(event) => {
          selectCurrency(event.target.value);
        }}
      />

      <AmountInput
        label="Amount"
        currency={currency}
        value={amount}
        onValueChange={setAmount}
      />
    </form>
  );
}

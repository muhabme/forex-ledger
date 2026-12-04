import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError } from "@/api/client/api-client.ts";
import { categoriesQueryOptions } from "@/api/queries/categories.ts";
import { currenciesQueryOptions } from "@/api/queries/currencies.ts";
import { expensesMutationOptions } from "@/api/queries/expenses.ts";
import type { Category } from "@/api/services/categories.service.ts";
import type { Currency } from "@/api/services/currencies.service.ts";
import type { Expense } from "@/api/services/expenses.service.ts";
import { AmountInput } from "@/components/AmountInput/index.ts";
import { Button } from "@/components/Button/index.ts";
import { Input } from "@/components/Input/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { Select } from "@/components/Select/index.ts";
import { fromMinorUnits, toMinorUnits } from "@/lib/minor-units.ts";
import { roundAmount } from "@/lib/round-amount.ts";
import { useFocusFirstError } from "@/lib/use-focus-first-error.ts";

type FieldName = "currency" | "amount" | "date" | "categoryId" | "description";
type FieldErrors = Partial<Record<FieldName, string>>;

const LABELS: Record<FieldName, string> = {
  currency: "Currency",
  amount: "Amount",
  date: "Date",
  categoryId: "Category",
  description: "Description",
};

// Today in the user's time zone as YYYY-MM-DD
function today(): string {
  return new Date().toLocaleDateString("en-CA");
}

// The back end names the property, so "categoryId must be ..." becomes
// "Category must be ..." under its field
function toFieldErrors(error: Error): FieldErrors {
  if (!(error instanceof ApiError)) {
    return {};
  }

  const fieldErrors: FieldErrors = {};

  for (const [property, message] of Object.entries(error.fieldErrors)) {
    if (property in LABELS) {
      const field = property as FieldName;

      fieldErrors[field] = message.startsWith(field)
        ? LABELS[field] + message.slice(field.length)
        : message;
    }
  }

  return fieldErrors;
}

// Errors that aren't about one field, like a missing exchange rate
function describeSaveError(error: Error): string | null {
  if (Object.keys(toFieldErrors(error)).length > 0) {
    return null;
  }

  return error instanceof ApiError && error.serverMessage !== undefined
    ? error.serverMessage
    : "Could not save the expense. Try again.";
}

interface ExpenseFormProps {
  expense?: Expense;
  onSaved?: (expense: Expense) => void;
}

export function ExpenseForm({ expense, onSaved }: ExpenseFormProps) {
  const currenciesQuery = useQuery(currenciesQueryOptions.list());
  const categoriesQuery = useQuery(categoriesQueryOptions.list());

  return (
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
            <ExpenseFields
              currencies={currencies}
              categories={categories}
              expense={expense}
              onSaved={onSaved}
            />
          )}
        </QueryState>
      )}
    </QueryState>
  );
}

function ExpenseFields({
  currencies,
  categories,
  expense,
  onSaved,
}: ExpenseFormProps & {
  currencies: Currency[];
  categories: Category[];
}) {
  const queryClient = useQueryClient();
  const isNew = expense === undefined;
  const { mutate, isPending, isSuccess, error, reset } = useMutation(
    isNew
      ? expensesMutationOptions.create(queryClient)
      : expensesMutationOptions.update(queryClient, expense.id),
  );
  const [currencyCode, setCurrencyCode] = useState(expense?.currency ?? "");
  const [amount, setAmount] = useState(() =>
    isNew
      ? ""
      : fromMinorUnits(
          expense.amount,
          currencies.find(({ code }) => code === expense.currency)?.decimals ??
            2,
        ),
  );
  const [date, setDate] = useState(expense?.date ?? today());
  const [categoryId, setCategoryId] = useState(expense?.categoryId ?? "");
  const [description, setDescription] = useState(expense?.description ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const { formRef, focusFirstError } = useFocusFirstError();

  const currency = currencies.find(({ code }) => code === currencyCode);
  const saveError = error === null ? null : describeSaveError(error);

  // Editing a field clears its error and the last save's message
  function edited(field: FieldName) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    reset();
  }

  function selectCurrency(code: string) {
    setCurrencyCode(code);
    edited("currency");

    // "12.35" EUR -> "12" JPY
    const newCurrency = currencies.find((option) => option.code === code);

    if (newCurrency !== undefined) {
      setAmount((current) => roundAmount(current, newCurrency.decimals));
    }
  }

  function findMissing(): FieldErrors {
    const missing: FieldErrors = {};

    if (currency === undefined) {
      missing.currency = "Choose a currency.";
    } else if (toMinorUnits(amount, currency.decimals) === 0) {
      missing.amount = "Enter an amount.";
    }

    if (date === "") {
      missing.date = "Choose a date.";
    }

    if (categoryId === "") {
      missing.categoryId = "Choose a category.";
    }

    return missing;
  }

  return (
    <form
      ref={formRef}
      aria-label={isNew ? "Add expense" : "Edit expense"}
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        const missing = findMissing();

        if (currency === undefined || Object.keys(missing).length > 0) {
          setErrors(missing);
          focusFirstError();

          return;
        }

        const trimmed = description.trim();

        mutate(
          {
            amount: toMinorUnits(amount, currency.decimals),
            currency: currency.code,
            date,
            categoryId,
            ...(trimmed === "" ? {} : { description: trimmed }),
          },
          {
            onSuccess: (saved) => {
              setErrors({});

              // Currency, date and category stay for the next expense
              if (isNew) {
                setAmount("");
                setDescription("");
              }

              onSaved?.(saved);
            },
            onError: (saveFailure) => {
              setErrors(toFieldErrors(saveFailure));
              focusFirstError();
            },
          },
        );
      }}
    >
      <Select
        label={LABELS.currency}
        placeholder="Select a currency"
        options={currencies.map(({ code, name }) => ({
          value: code,
          label: `${code} - ${name}`,
        }))}
        value={currencyCode}
        error={errors.currency}
        onChange={(event) => {
          selectCurrency(event.target.value);
        }}
      />

      <AmountInput
        label={LABELS.amount}
        currency={currency}
        value={amount}
        error={errors.amount}
        onValueChange={(value) => {
          // Blur rounds the value, not an edit if nothing changed
          if (value !== amount) {
            setAmount(value);
            edited("amount");
          }
        }}
      />

      <Input
        label={LABELS.date}
        type="date"
        max={today()}
        value={date}
        error={errors.date}
        onChange={(event) => {
          setDate(event.target.value);
          edited("date");
        }}
      />

      <Select
        label={LABELS.categoryId}
        placeholder="Select a category"
        options={categories.map(({ id, name }) => ({ value: id, label: name }))}
        value={categoryId}
        error={errors.categoryId}
        onChange={(event) => {
          setCategoryId(event.target.value);
          edited("categoryId");
        }}
      />

      <Input
        label={LABELS.description}
        hint="Optional."
        maxLength={200}
        value={description}
        error={errors.description}
        onChange={(event) => {
          setDescription(event.target.value);
          edited("description");
        }}
      />

      {saveError === null ? null : (
        <p role="alert" className="text-danger">
          {saveError}
        </p>
      )}

      {/* Always there, screen readers can miss a status added with its text */}
      <p role="status" className="font-semibold text-secondary empty:sr-only">
        {isNew && isSuccess ? "Expense saved." : null}
      </p>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : isNew ? "Save expense" : "Save changes"}
      </Button>
    </form>
  );
}

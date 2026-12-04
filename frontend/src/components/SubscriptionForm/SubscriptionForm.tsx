import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { AmountInput } from "@/components/AmountInput/index.ts";
import { Button } from "@/components/Button/index.ts";
import { Input } from "@/components/Input/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { Select } from "@/components/Select/index.ts";
import { BILLING_CYCLE_LABELS } from "@/lib/billing-cycle.ts";
import { findCurrency } from "@/lib/format.ts";
import { fromMinorUnits, toMinorUnits } from "@/lib/minor-units.ts";
import { roundAmount } from "@/lib/round-amount.ts";
import { describeSaveError, toFieldErrors } from "@/lib/save-errors.ts";
import { today } from "@/lib/today.ts";
import { categoriesQueryOptions } from "@/network/queries/categories.ts";
import { currenciesQueryOptions } from "@/network/queries/currencies.ts";
import { subscriptionsMutationOptions } from "@/network/queries/subscriptions.ts";
import type { Category } from "@/network/services/categories.service.ts";
import type { Currency } from "@/network/services/currencies.service.ts";
import type {
  BillingCycle,
  Subscription,
} from "@/network/services/subscriptions.service.ts";

type FieldName =
  | "name"
  | "currency"
  | "price"
  | "billingCycle"
  | "nextBillingDate"
  | "categoryId";
type FieldErrors = Partial<Record<FieldName, string>>;

const LABELS: Record<FieldName, string> = {
  name: "Name",
  currency: "Currency",
  price: "Price",
  billingCycle: "Billing cycle",
  nextBillingDate: "Next charge",
  categoryId: "Category",
};

const BILLING_CYCLES = Object.entries(BILLING_CYCLE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

interface SubscriptionFormProps {
  // The subscription to edit, or none to add a new one
  subscription?: Subscription;
  onSaved: (subscription: Subscription) => void;
}

export function SubscriptionForm({
  subscription,
  onSaved,
}: SubscriptionFormProps) {
  const currenciesQuery = useQuery(currenciesQueryOptions.list());
  const categoriesQuery = useQuery(categoriesQueryOptions.list());

  return (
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
            <SubscriptionFields
              currencies={currencies}
              categories={categories}
              subscription={subscription}
              onSaved={onSaved}
            />
          )}
        </QueryState>
      )}
    </QueryState>
  );
}

function SubscriptionFields({
  currencies,
  categories,
  subscription,
  onSaved,
}: SubscriptionFormProps & {
  currencies: Currency[];
  categories: Category[];
}) {
  const queryClient = useQueryClient();
  const isNew = subscription === undefined;
  const { mutate, isPending, error, reset } = useMutation(
    isNew
      ? subscriptionsMutationOptions.create(queryClient)
      : subscriptionsMutationOptions.update(queryClient, subscription.id),
  );
  const [name, setName] = useState(subscription?.name ?? "");
  const [currencyCode, setCurrencyCode] = useState(
    subscription?.currency ?? "",
  );
  const [price, setPrice] = useState(() =>
    isNew
      ? ""
      : fromMinorUnits(
          subscription.price,
          findCurrency(currencies, subscription.currency).decimals,
        ),
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    subscription?.billingCycle ?? "monthly",
  );
  const [nextBillingDate, setNextBillingDate] = useState(
    () => subscription?.nextBillingDate ?? today(),
  );
  const [categoryId, setCategoryId] = useState(subscription?.categoryId ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});

  const currency = currencies.find(({ code }) => code === currencyCode);
  const saveError =
    error === null
      ? null
      : describeSaveError(
          error,
          LABELS,
          "Could not save the subscription. Try again.",
        );

  // Editing a field clears its error and the last save's message
  function edited(field: FieldName) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    reset();
  }

  function selectCurrency(code: string) {
    setCurrencyCode(code);
    edited("currency");

    // Re-round for the new currency, so "12.35" EUR becomes "12" JPY
    const newCurrency = currencies.find((option) => option.code === code);

    if (newCurrency !== undefined) {
      setPrice((current) => roundAmount(current, newCurrency.decimals));
    }
  }

  function findMissing(): FieldErrors {
    const missing: FieldErrors = {};

    if (name.trim() === "") {
      missing.name = "Enter a name.";
    }

    if (currency === undefined) {
      missing.currency = "Choose a currency.";
    } else if (toMinorUnits(price, currency.decimals) === 0) {
      missing.price = "Enter a price.";
    }

    if (nextBillingDate === "") {
      missing.nextBillingDate = "Choose a date.";
    }

    if (categoryId === "") {
      missing.categoryId = "Choose a category.";
    }

    return missing;
  }

  return (
    <form
      aria-label={isNew ? "Add subscription" : "Edit subscription"}
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        const missing = findMissing();

        if (currency === undefined || Object.keys(missing).length > 0) {
          setErrors(missing);

          return;
        }

        mutate(
          {
            name: name.trim(),
            price: toMinorUnits(price, currency.decimals),
            currency: currency.code,
            billingCycle,
            nextBillingDate,
            categoryId,
          },
          {
            onSuccess: (saved) => {
              onSaved(saved);
            },
            onError: (saveFailure) => {
              setErrors(toFieldErrors(saveFailure, LABELS));
            },
          },
        );
      }}
    >
      <Input
        label={LABELS.name}
        maxLength={100}
        value={name}
        error={errors.name}
        onChange={(event) => {
          setName(event.target.value);
          edited("name");
        }}
      />

      <Select
        label={LABELS.currency}
        placeholder="Select a currency"
        options={currencies.map(({ code, name: currencyName }) => ({
          value: code,
          label: `${code} – ${currencyName}`,
        }))}
        value={currencyCode}
        error={errors.currency}
        onChange={(event) => {
          selectCurrency(event.target.value);
        }}
      />

      <AmountInput
        label={LABELS.price}
        currency={currency}
        value={price}
        error={errors.price}
        onValueChange={(value) => {
          // Leaving the field rounds it, which isn't an edit when nothing changes
          if (value !== price) {
            setPrice(value);
            edited("price");
          }
        }}
      />

      <Select
        label={LABELS.billingCycle}
        options={BILLING_CYCLES}
        value={billingCycle}
        error={errors.billingCycle}
        onChange={(event) => {
          setBillingCycle(event.target.value as BillingCycle);
          edited("billingCycle");
        }}
      />

      <Input
        label={LABELS.nextBillingDate}
        hint="Charges due by today are recorded as expenses right away."
        type="date"
        value={nextBillingDate}
        error={errors.nextBillingDate}
        onChange={(event) => {
          setNextBillingDate(event.target.value);
          edited("nextBillingDate");
        }}
      />

      <Select
        label={LABELS.categoryId}
        hint="Its charges are filed under this category."
        placeholder="Select a category"
        options={categories.map(({ id, name: categoryName }) => ({
          value: id,
          label: categoryName,
        }))}
        value={categoryId}
        error={errors.categoryId}
        onChange={(event) => {
          setCategoryId(event.target.value);
          edited("categoryId");
        }}
      />

      {saveError === null ? null : (
        <p role="alert" className="text-danger">
          {saveError}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : isNew ? "Save subscription" : "Save changes"}
      </Button>
    </form>
  );
}

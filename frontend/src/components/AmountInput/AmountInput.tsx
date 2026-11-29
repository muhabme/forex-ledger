import type { Currency } from "@/api/services/currencies.service.ts";
import type { InputProps } from "@/components/Input/index.ts";
import { Input } from "@/components/Input/index.ts";
import { parseAmountInput, roundAmount } from "@/lib/round-amount.ts";

export type AmountInputProps = Pick<InputProps, "label" | "error"> & {
  currency: Pick<Currency, "code" | "decimals"> | undefined;
  value: string;
  onValueChange: (value: string) => void;
};

function describeDecimals(decimals: number | undefined): string {
  if (decimals === undefined) {
    return "Choose a currency first.";
  }

  if (decimals === 0) {
    return "Whole amounts only. Decimals are rounded off.";
  }

  return `Up to ${String(decimals)} decimal places. Extra digits are rounded.`;
}

// Rounds on blur. A comma is a decimal point, or a thousands separator without
// decimals
export function AmountInput({
  label,
  error,
  currency,
  value,
  onValueChange,
}: AmountInputProps) {
  const decimals = currency?.decimals;

  return (
    <Input
      label={label}
      error={error}
      // Text with a decimal keypad, since type="number" accepts "1e5" and
      // hands back "" for anything it can't parse
      type="text"
      inputMode="decimal"
      className="tabular-nums"
      hint={describeDecimals(decimals)}
      suffix={currency?.code}
      placeholder={decimals === undefined ? "" : (0).toFixed(decimals)}
      disabled={decimals === undefined}
      value={value}
      onChange={(event) => {
        const typed =
          decimals === undefined
            ? null
            : parseAmountInput(event.target.value, decimals);

        if (typed !== null) {
          onValueChange(typed);
        }
      }}
      onBlur={() => {
        if (decimals !== undefined) {
          onValueChange(roundAmount(value, decimals));
        }
      }}
    />
  );
}

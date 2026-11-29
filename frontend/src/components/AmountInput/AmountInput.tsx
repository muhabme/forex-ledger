import type { InputProps } from "@/components/Input/index.ts";
import { Input } from "@/components/Input/index.ts";
import { cn } from "@/lib/cn.ts";
import { parseAmountInput, roundAmount } from "@/lib/round-amount.ts";
import type { Currency } from "@/network/services/currencies.service.ts";

export type AmountInputProps = Omit<
  InputProps,
  "type" | "inputMode" | "value" | "onChange" | "suffix"
> & {
  /** The amount's currency; without one the field is disabled. */
  currency: Pick<Currency, "code" | "decimals"> | undefined;
  value: string;
  onValueChange: (value: string) => void;
};

function describeDecimals(decimals: number | undefined): string {
  if (decimals === undefined) {
    return "Choose a currency first.";
  }

  if (decimals === 0) {
    return "Whole amounts only; decimals are rounded off.";
  }

  return `Up to ${String(decimals)} decimal places; extra digits are rounded.`;
}

/**
 * A money amount in a given currency. Keystrokes that cannot form an amount
 * are ignored, a comma is read as the decimal point, and leaving the field
 * rounds the amount to the currency's decimals.
 */
export function AmountInput({
  currency,
  value,
  onValueChange,
  hint,
  placeholder,
  disabled,
  className,
  onBlur,
  ...inputProps
}: AmountInputProps) {
  const decimals = currency?.decimals;

  return (
    <Input
      {...inputProps}
      // Text with a decimal keypad rather than type="number", which accepts
      // "1e5" and hands back "" for anything it cannot parse.
      type="text"
      inputMode="decimal"
      className={cn("tabular-nums", className)}
      hint={hint ?? describeDecimals(decimals)}
      suffix={currency?.code}
      placeholder={
        placeholder ?? (decimals === undefined ? "" : (0).toFixed(decimals))
      }
      disabled={disabled ?? decimals === undefined}
      value={value}
      onChange={(event) => {
        const typed = parseAmountInput(event.target.value);

        if (typed !== null) {
          onValueChange(typed);
        }
      }}
      onBlur={(event) => {
        if (decimals !== undefined) {
          onValueChange(roundAmount(value, decimals));
        }

        onBlur?.(event);
      }}
    />
  );
}

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import type { AmountInputProps } from "./AmountInput.tsx";
import { AmountInput } from "./AmountInput.tsx";

const EUR = { code: "EUR", decimals: 2 };
const JPY = { code: "JPY", decimals: 0 };
const KWD = { code: "KWD", decimals: 3 };

function StatefulAmount({ currency }: Pick<AmountInputProps, "currency">) {
  const [value, setValue] = useState("");

  return (
    <AmountInput
      label="Amount"
      currency={currency}
      value={value}
      onValueChange={setValue}
    />
  );
}

function renderAmount(currency: AmountInputProps["currency"]) {
  render(<StatefulAmount currency={currency} />);

  return screen.getByLabelText<HTMLInputElement>("Amount");
}

describe("AmountInput", () => {
  afterEach(() => {
    cleanup();
  });

  it("is disabled until it has a currency", () => {
    const amount = renderAmount(undefined);

    expect(amount.disabled).toBe(true);
    expect(screen.getByText("Choose a currency first.")).toBeDefined();
  });

  it("shows the currency's code, decimals and a matching placeholder", () => {
    const amount = renderAmount(EUR);

    expect(amount.disabled).toBe(false);
    expect(amount.placeholder).toBe("0.00");
    expect(screen.getByText("EUR")).toBeDefined();
    expect(
      screen.getByText("Up to 2 decimal places; extra digits are rounded."),
    ).toBeDefined();
  });

  it.each([
    [EUR, "12.345", "12.35"],
    [JPY, "12.5", "13"],
    [KWD, "1.2345", "1.235"],
  ])(
    "rounds to the decimals of $code when leaving the field",
    (currency, typed, rounded) => {
      const amount = renderAmount(currency);

      fireEvent.change(amount, { target: { value: typed } });
      expect(amount.value).toBe(typed);

      fireEvent.blur(amount);
      expect(amount.value).toBe(rounded);
    },
  );

  it.each([
    ["a letter", "12", "12a"],
    ["a second decimal point", "1.5", "1.5."],
    ["a minus sign", "", "-"],
    ["a space", "12", "12 "],
    ["pasted text", "", "twelve"],
  ])("ignores %s", (_case, before, typed) => {
    const amount = renderAmount(EUR);

    fireEvent.change(amount, { target: { value: before } });
    fireEvent.change(amount, { target: { value: typed } });

    expect(amount.value).toBe(before);
  });

  it("accepts a comma as the decimal separator", () => {
    const amount = renderAmount(EUR);

    fireEvent.change(amount, { target: { value: "12,5" } });

    expect(amount.value).toBe("12.5");
  });
});

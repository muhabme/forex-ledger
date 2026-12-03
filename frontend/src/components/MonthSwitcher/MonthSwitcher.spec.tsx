// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { addMonths, currentMonth } from "@/lib/month.ts";

import { MonthSwitcher } from "./MonthSwitcher.tsx";

function button(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>("button", { name });
}

describe("MonthSwitcher", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the month and steps one month either way", () => {
    const onMonthChange = vi.fn();

    render(<MonthSwitcher month="2026-01" onMonthChange={onMonthChange} />);

    expect(screen.getByText("January 2026")).toBeDefined();

    fireEvent.click(button("Previous month"));
    fireEvent.click(button("Next month"));

    expect(onMonthChange.mock.calls).toEqual([["2025-12"], ["2026-02"]]);
  });

  it("doesn't go past the current month", () => {
    render(<MonthSwitcher month={currentMonth()} onMonthChange={vi.fn()} />);

    expect(button("Next month").disabled).toBe(true);
    expect(button("Previous month").disabled).toBe(false);
  });

  it("allows the next month from an earlier one", () => {
    render(
      <MonthSwitcher
        month={addMonths(currentMonth(), -1)}
        onMonthChange={vi.fn()}
      />,
    );

    expect(button("Next month").disabled).toBe(false);
  });
});

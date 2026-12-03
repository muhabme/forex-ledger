import { afterEach, describe, expect, it, vi } from "vitest";

import { addMonths, currentMonth, formatMonth, isMonth } from "./month.ts";

describe("isMonth", () => {
  it.each(["2026-01", "2026-12"])("accepts %j", (text) => {
    expect(isMonth(text)).toBe(true);
  });

  it.each(["", "2026-13", "2026-00", "2026-1", "november", "2026-11-01"])(
    "rejects %j",
    (text) => {
      expect(isMonth(text)).toBe(false);
    },
  );
});

describe("currentMonth", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is the month of the local date", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 3, 12) });

    expect(currentMonth()).toBe("2026-12");
  });
});

describe("addMonths", () => {
  it.each([
    ["2026-11", 1, "2026-12"],
    ["2026-12", 1, "2027-01"],
    ["2026-01", -1, "2025-12"],
    ["2026-03", -14, "2025-01"],
  ])("moves %s by %i to %s", (month, months, expected) => {
    expect(addMonths(month, months)).toBe(expected);
  });
});

describe("formatMonth", () => {
  it("spells out the month and year", () => {
    expect(formatMonth("2026-11")).toBe("November 2026");
  });
});

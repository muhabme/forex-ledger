import { describe, expect, it } from "vitest";

import { addMonths } from "./month.ts";

describe("addMonths", () => {
  it.each([
    ["2026-11", 1, "2026-12"],
    ["2026-12", 1, "2027-01"],
    ["2027-01", -1, "2026-12"],
  ])("moves %s by %i to %s", (month, months, expected) => {
    expect(addMonths(month, months)).toBe(expected);
  });
});

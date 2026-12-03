// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AddExpensePage } from "./AddExpensePage.tsx";

describe("AddExpensePage", () => {
  beforeEach(() => {
    // The form's data isn't what these tests are about, so requests never answer
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each([
    ["/expenses/new?month=2026-10", "/expenses?month=2026-10"],
    ["/expenses/new", "/expenses"],
    ["/expenses/new?month=2026-13", "/expenses"],
  ])("from %s, links back to %s", (path, expected) => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[path]}>
          <AddExpensePage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole("link", { name: "← Expenses" }).getAttribute("href"),
    ).toBe(expected);
  });
});

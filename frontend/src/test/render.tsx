import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, vi } from "vitest";

const CURRENCIES = [
  { code: "EUR", name: "Euro", decimals: 2 },
  { code: "USD", name: "United States Dollar", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", decimals: 0 },
];

const CATEGORIES = [
  { id: "c1", name: "Groceries" },
  { id: "c2", name: "Entertainment" },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Fake API: GETs answer from the given paths, saves answer what was sent
export function fakeApi(answers: Record<string, unknown> = {}) {
  const paths: Record<string, unknown> = {
    "/api/currencies": CURRENCIES,
    "/api/categories": CATEGORIES,
    ...answers,
  };
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    const body = sentBody(init);

    return Promise.resolve(
      Response.json(
        body === undefined ? (paths[url] ?? []) : { id: "new", ...body },
      ),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function sentBody(init?: RequestInit): object | undefined {
  return typeof init?.body === "string"
    ? (JSON.parse(init.body) as object)
    : undefined;
}

export function sent(fetch: ReturnType<typeof fakeApi>): object[] {
  return fetch.mock.calls.flatMap(([, init]) => sentBody(init) ?? []);
}

export function renderWithApi(ui: ReactNode, path = "/") {
  render(
    // No retries, so errors show right away
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

export async function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(await screen.findByLabelText(label), {
      target: { value },
    });
  }
}

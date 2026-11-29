// @vitest-environment jsdom
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { QueryState } from "./QueryState.tsx";

function Fruits({ queryFn }: { queryFn: () => Promise<string[]> }) {
  const query = useQuery({ queryKey: ["fruits"], queryFn, retry: false });

  return (
    <QueryState query={query} loading="Loading fruits…" error="No fruits.">
      {(fruits) => <p>{fruits.join(", ")}</p>}
    </QueryState>
  );
}

function renderFruits(queryFn: () => Promise<string[]>) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Fruits queryFn={queryFn} />
    </QueryClientProvider>,
  );
}

describe("QueryState", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the loading message while the query is pending", () => {
    renderFruits(() => new Promise(() => {}));

    expect(screen.getByText("Loading fruits…")).toBeDefined();
  });

  it("shows the error message as an alert when the query fails", async () => {
    renderFruits(() => Promise.reject(new Error("down")));

    expect((await screen.findByRole("alert")).textContent).toBe("No fruits.");
  });

  it("renders the data once the query succeeds", async () => {
    renderFruits(() => Promise.resolve(["apple", "pear"]));

    expect(await screen.findByText("apple, pear")).toBeDefined();
    expect(screen.queryByText("Loading fruits…")).toBeNull();
  });
});

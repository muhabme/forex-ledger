// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppRoutes } from "./AppRoutes.tsx";

function renderAt(path: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AppRoutes", () => {
  beforeEach(() => {
    // The pages' data isn't what these tests are about, so requests never answer
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(["/", "/nowhere"])("sends %s to the dashboard", async (path) => {
    renderAt(path);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Dashboard" }),
    ).toBeDefined();
  });

  it("shows the expenses", async () => {
    renderAt("/expenses");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Expenses" }),
    ).toBeDefined();
  });

  it("shows the add expense page", async () => {
    renderAt("/expenses/new");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Add expense" }),
    ).toBeDefined();
  });

  it("shows the edit expense page", async () => {
    renderAt("/expenses/e1/edit");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Edit expense" }),
    ).toBeDefined();
  });

  it.each([
    ["/subscriptions", "Subscriptions"],
    ["/subscriptions/new", "Add subscription"],
    ["/subscriptions/s1/edit", "Edit subscription"],
    ["/settings", "Settings"],
  ])("shows %s", async (path, heading) => {
    renderAt(path);

    expect(
      await screen.findByRole("heading", { level: 1, name: heading }),
    ).toBeDefined();
  });

  it("links to the settings from the header", async () => {
    renderAt("/settings");

    const link = await screen.findByRole("link", { name: "Settings" });

    expect(link.getAttribute("href")).toBe("/settings");
    expect(link.getAttribute("aria-current")).toBe("page");
  });

  it("marks the current page in the navigation", async () => {
    renderAt("/expenses");

    const link = await screen.findByRole("link", { name: "Expenses" });

    expect(link.getAttribute("aria-current")).toBe("page");
    expect(
      screen
        .getByRole("link", { name: "Dashboard" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });
});

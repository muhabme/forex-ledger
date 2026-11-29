// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HealthGate } from "./HealthGate.tsx";

// jsdom has no AnimationEvent, define it before React loads so the fade-out test sees the event.
vi.hoisted(() => {
  if (!("AnimationEvent" in globalThis)) {
    Object.defineProperty(globalThis, "AnimationEvent", { value: Event });
  }
});

function renderGate() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <HealthGate>
        <p>The app</p>
      </HealthGate>
    </QueryClientProvider>,
  );
}

const HEALTHY = () => Response.json({ status: "ok", database: "up" });
const DATABASE_DOWN = () =>
  Response.json({ status: "error", database: "down" }, { status: 503 });

describe("HealthGate", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows a connecting overlay instead of the app while checking", () => {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

    renderGate();

    expect(screen.getByRole("status").textContent).toBe(
      "Connecting to ForexLedger…",
    );
    expect(screen.queryByText("The app")).toBeNull();
  });

  it("renders the app once the API and database are up", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(HEALTHY()));

    renderGate();

    expect(await screen.findByText("The app")).toBeDefined();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("fades the overlay out over the app, then removes it", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(HEALTHY()));

    renderGate();
    await screen.findByText("The app");

    // Still on screen while it fades, but hidden from assistive technology.
    const overlay = screen.getByTestId("health-gate-fading-overlay");

    expect(overlay.classList.contains("animate-fade-out")).toBe(true);
    expect(overlay.getAttribute("aria-hidden")).toBe("true");

    // jsdom runs no CSS animations, so the end of the fade is fired by hand.
    fireEvent.animationEnd(overlay);

    expect(screen.queryByTestId("health-gate-fading-overlay")).toBeNull();
  });

  it.each([
    [
      "the database is down (503)",
      () => vi.fn().mockResolvedValue(DATABASE_DOWN()),
      "The server is running but cannot reach its database.",
    ],
    [
      "the API cannot be reached",
      () => vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
      "The server cannot be reached.",
    ],
  ])(
    "shows an error overlay instead of the app when %s",
    async (_case, makeFetch, reason) => {
      vi.stubGlobal("fetch", makeFetch());

      renderGate();

      const alert = await screen.findByRole("alert");

      expect(alert.textContent).toContain("ForexLedger is unavailable");
      expect(alert.textContent).toContain(reason);
      expect(screen.queryByText("The app")).toBeNull();
    },
  );

  it("renders the app after a successful retry", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValue(HEALTHY()),
    );

    renderGate();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByText("The app")).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

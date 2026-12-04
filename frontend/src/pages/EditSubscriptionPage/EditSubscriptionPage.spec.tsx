// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Subscription } from "@/network/services/subscriptions.service.ts";

import { EditSubscriptionPage } from "./EditSubscriptionPage.tsx";

const CURRENCIES = [{ code: "EUR", name: "Euro", decimals: 2 }];
const CATEGORIES = [{ id: "c1", name: "Entertainment" }];

const NETFLIX: Subscription = {
  id: "s1",
  name: "Netflix",
  price: 1599,
  currency: "EUR",
  billingCycle: "monthly",
  nextBillingDate: "2026-12-15",
  categoryId: "c1",
};

// Answers the currencies, the categories and the subscription (or a 404 when
// it is null). PATCH answers with the body it was sent, and DELETE with the
// response given
function stubApi({
  subscription = NETFLIX,
  deleted = () => new Response(null, { status: 204 }),
}: { subscription?: Subscription | null; deleted?: () => Response } = {}) {
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (url === "/api/currencies") {
      return Promise.resolve(Response.json(CURRENCIES));
    }

    if (url === "/api/categories") {
      return Promise.resolve(Response.json(CATEGORIES));
    }

    if (init?.method === "PATCH") {
      return Promise.resolve(
        Response.json({ ...NETFLIX, ...JSON.parse(init.body as string) }),
      );
    }

    if (init?.method === "DELETE") {
      return Promise.resolve(deleted());
    }

    return Promise.resolve(
      subscription === null
        ? Response.json(
            { status: 404, message: "Subscription not found." },
            { status: 404 },
          )
        : Response.json(subscription),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function requests(fetch: ReturnType<typeof stubApi>, method: string): string[] {
  return fetch.mock.calls
    .filter(([, init]) => (init?.method ?? "GET") === method)
    .map(([url]) => url);
}

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/subscriptions/s1/edit"]}>
        <Routes>
          <Route path="/subscriptions" element={<p>The list</p>} />
          <Route
            path="/subscriptions/:id/edit"
            element={<EditSubscriptionPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function findField(label: string): Promise<HTMLInputElement> {
  return screen.findByLabelText<HTMLInputElement>(label);
}

describe("EditSubscriptionPage", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("fills the form with the subscription and links back to the list", async () => {
    stubApi();

    renderPage();

    expect((await findField("Name")).value).toBe("Netflix");
    expect((await findField("Price")).value).toBe("15.99");
    expect(
      screen
        .getByRole("link", { name: "← Subscriptions" })
        .getAttribute("href"),
    ).toBe("/subscriptions");
  });

  it("saves the changes and goes back to the list", async () => {
    const fetch = stubApi();

    renderPage();
    fireEvent.change(await findField("Price"), { target: { value: "17.99" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("The list")).toBeDefined();
    expect(requests(fetch, "PATCH")).toEqual(["/api/subscriptions/s1"]);
  });

  it("says when the subscription doesn't exist, without asking again", async () => {
    const fetch = stubApi({ subscription: null });

    renderPage();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "This subscription doesn't exist. It may have been deleted.",
    );
    expect(requests(fetch, "GET")).toEqual(["/api/subscriptions/s1"]);
  });

  describe("deleting", () => {
    async function startDeleting() {
      fireEvent.click(
        await screen.findByRole("button", { name: "Delete subscription" }),
      );
    }

    it("asks first, saying its expenses are kept", async () => {
      const fetch = stubApi();

      renderPage();
      await startDeleting();

      expect(
        screen.getByRole("group", { name: "Delete this subscription?" }),
      ).toBeDefined();
      expect(
        screen.getByText(
          "This can't be undone. The expenses it already charged are kept.",
        ),
      ).toBeDefined();

      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.queryByRole("group")).toBeNull();
      expect(requests(fetch, "DELETE")).toEqual([]);
    });

    it("deletes the subscription and goes back to the list", async () => {
      const fetch = stubApi();

      renderPage();
      await startDeleting();
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect(await screen.findByText("The list")).toBeDefined();
      expect(requests(fetch, "DELETE")).toEqual(["/api/subscriptions/s1"]);
      // The deleted subscription isn't asked for again
      expect(
        requests(fetch, "GET").filter((url) => url === "/api/subscriptions/s1"),
      ).toHaveLength(1);
    });

    it("shows a message when deleting fails", async () => {
      stubApi({ deleted: () => new Response(null, { status: 500 }) });

      renderPage();
      await startDeleting();
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect((await screen.findByRole("alert")).textContent).toBe(
        "Could not delete the subscription. Try again.",
      );
    });
  });
});

// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Subscription } from "@/network/services/subscriptions.service.ts";

import { SubscriptionForm } from "./SubscriptionForm.tsx";

const CURRENCIES = [
  { code: "EUR", name: "Euro", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", decimals: 0 },
];

const CATEGORIES = [
  { id: "c1", name: "Entertainment" },
  { id: "c2", name: "Health" },
];

const GYM: Subscription = {
  id: "s2",
  name: "Gym",
  price: 9800,
  currency: "JPY",
  billingCycle: "yearly",
  nextBillingDate: "2027-03-01",
  categoryId: "c2",
};

// Answers the currencies and the categories, and saving (POST or PATCH) with
// the given response
function stubApi(
  saved: (body: object) => Response = (body) =>
    Response.json({ id: "s1", ...body }, { status: 201 }),
) {
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === "POST" || init?.method === "PATCH") {
      return Promise.resolve(saved(JSON.parse(init.body as string) as object));
    }

    return Promise.resolve(
      Response.json(url === "/api/categories" ? CATEGORIES : CURRENCIES),
    );
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
}

function posted(fetch: ReturnType<typeof stubApi>): unknown[] {
  return fetch.mock.calls
    .filter(([, init]) => init?.method === "POST")
    .map(([, init]) => JSON.parse(init?.body as string) as unknown);
}

function renderForm(onSaved = vi.fn(), subscription?: Subscription) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <SubscriptionForm subscription={subscription} onSaved={onSaved} />
    </QueryClientProvider>,
  );

  return onSaved;
}

async function findField(label: string): Promise<HTMLInputElement> {
  return screen.findByLabelText<HTMLInputElement>(label);
}

async function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(await findField(label), { target: { value } });
  }
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: "Save subscription" }));
}

describe("SubscriptionForm", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("starts monthly from today", async () => {
    stubApi();

    renderForm();

    expect((await findField("Billing cycle")).value).toBe("monthly");
    expect((await findField("Next charge")).value).toBe(
      new Date().toLocaleDateString("en-CA"),
    );
  });

  it("offers the three billing cycles", async () => {
    stubApi();

    renderForm();

    const options = Array.from(
      (await findField("Billing cycle")).querySelectorAll("option"),
      (option) => option.textContent,
    );

    expect(options).toEqual(["Weekly", "Monthly", "Yearly"]);
  });

  it("saves the subscription in minor units and hands it back", async () => {
    const fetch = stubApi();
    const onSaved = renderForm();

    await fill({
      Name: "  Netflix  ",
      Currency: "EUR",
      Price: "15.99",
      "Billing cycle": "yearly",
      "Next charge": "2026-12-15",
      Category: "c1",
    });
    save();

    const expected = {
      name: "Netflix",
      price: 1599,
      currency: "EUR",
      billingCycle: "yearly",
      nextBillingDate: "2026-12-15",
      categoryId: "c1",
    };

    await vi.waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith({ id: "s1", ...expected });
    });
    expect(posted(fetch)).toEqual([expected]);
  });

  it("points out missing fields instead of saving", async () => {
    const fetch = stubApi();

    renderForm();
    await fill({ Name: " ", "Next charge": "" });
    save();

    expect(await screen.findByText("Enter a name.")).toBeDefined();
    expect(screen.getByText("Choose a currency.")).toBeDefined();
    expect(screen.getByText("Choose a date.")).toBeDefined();
    expect(screen.getByText("Choose a category.")).toBeDefined();

    await fill({ Currency: "JPY" });
    save();

    expect(await screen.findByText("Enter a price.")).toBeDefined();
    expect(posted(fetch)).toEqual([]);
  });

  it("shows the back end's validation errors under their fields", async () => {
    stubApi(() =>
      Response.json(
        {
          status: 400,
          exception: "VALIDATION_EXCEPTION",
          message: "The given data was invalid.",
          errors: [
            {
              property: "nextBillingDate",
              constraints: {
                isDay: "nextBillingDate must be a real day as YYYY-MM-DD",
              },
            },
          ],
        },
        { status: 400 },
      ),
    );

    const onSaved = renderForm();

    await fill({
      Name: "Gym",
      Currency: "EUR",
      Price: "20",
      Category: "c2",
    });
    save();

    expect(
      await screen.findByText("Next charge must be a real day as YYYY-MM-DD"),
    ).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("shows a message when saving fails for another reason", async () => {
    stubApi(() => new Response(null, { status: 500 }));

    renderForm();
    await fill({ Name: "Gym", Currency: "EUR", Price: "20", Category: "c2" });
    save();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Could not save the subscription. Try again.",
    );
  });

  it("edits a subscription, starting from its values", async () => {
    const fetch = stubApi((body) => Response.json({ id: "s2", ...body }));
    const onSaved = renderForm(vi.fn(), GYM);

    expect((await findField("Name")).value).toBe("Gym");
    expect((await findField("Price")).value).toBe("9800");
    expect((await findField("Billing cycle")).value).toBe("yearly");
    expect((await findField("Next charge")).value).toBe("2027-03-01");
    expect((await findField("Category")).value).toBe("c2");

    await fill({ Price: "12000" });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await vi.waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith({ ...GYM, price: 12000 });
    });
    expect(
      fetch.mock.calls
        .filter(([, init]) => init?.method === "PATCH")
        .map(([url]) => url),
    ).toEqual(["/api/subscriptions/s2"]);
  });
});

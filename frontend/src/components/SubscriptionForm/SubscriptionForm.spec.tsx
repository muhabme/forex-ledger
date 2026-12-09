// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { fakeApi, fill, renderWithApi, sent } from "@/test/render.tsx";

import { SubscriptionForm } from "./SubscriptionForm.tsx";

describe("SubscriptionForm", () => {
  it("saves the subscription in minor units and hands it back", async () => {
    const fetch = fakeApi();
    const onSaved = vi.fn();
    const subscription = {
      name: "Netflix",
      price: 1599,
      currency: "EUR",
      billingCycle: "yearly",
      nextBillingDate: "2026-12-15",
      categoryId: "c2",
    };

    renderWithApi(<SubscriptionForm onSaved={onSaved} />);
    await fill({
      Name: "Netflix",
      Currency: "EUR",
      Price: "15.99",
      "Billing cycle": "yearly",
      "Next charge": "2026-12-15",
      Category: "c2",
    });
    fireEvent.click(screen.getByRole("button", { name: "Save subscription" }));

    await vi.waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith({ id: "new", ...subscription });
    });
    expect(sent(fetch)).toEqual([subscription]);
  });
});

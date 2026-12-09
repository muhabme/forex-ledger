// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { fakeApi, renderWithApi } from "@/test/render.tsx";

import { HomeCurrencyGate } from "./HomeCurrencyGate.tsx";

describe("HomeCurrencyGate", () => {
  it("asks for a home currency on first run", async () => {
    fakeApi({ "/api/settings": { homeCurrency: null } });

    renderWithApi(
      <HomeCurrencyGate>
        <p>The app</p>
      </HomeCurrencyGate>,
    );

    await screen.findByRole("region", { name: "Choose a home currency" });
    expect(screen.queryByText("The app")).toBeNull();
  });
});

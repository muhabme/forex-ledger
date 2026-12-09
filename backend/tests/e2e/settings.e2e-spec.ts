import { describe, expect, it } from "@jest/globals";

import { useTestApp } from "../helpers/app.js";
import { createExpense, listExpenses } from "../helpers/factories.js";

describe("/api/settings", () => {
  const t = useTestApp({ homeCurrency: null });

  async function setHomeCurrency(homeCurrency: string) {
    await t.api().put("/api/settings").send({ homeCurrency }).expect(200);
  }

  it("sets the home currency", async () => {
    await setHomeCurrency("EUR");

    await t.api().get("/api/settings").expect(200, { homeCurrency: "EUR" });
  });

  it("converts every expense to the new home currency at the rate of its date", async () => {
    await setHomeCurrency("EUR");
    await createExpense(t, { amount: 1000, date: "2026-11-20" });
    await createExpense(t, { amount: 2000, date: "2026-11-21" });
    t.fetchRate.mockImplementation((_base, _quote, date) =>
      Promise.resolve({ rate: date === "2026-11-20" ? "1.1" : "1.2", date }),
    );

    await setHomeCurrency("USD");

    expect(await listExpenses(t)).toMatchObject([
      { homeCurrency: "USD", homeAmount: 2400, rate: "1.2" },
      { homeCurrency: "USD", homeAmount: 1100, rate: "1.1" },
    ]);
  });

  it("looks up the rates for the new home currency ten at a time", async () => {
    await setHomeCurrency("EUR");

    for (let day = 1; day <= 12; day++) {
      await createExpense(t, {
        date: `2026-11-${String(day).padStart(2, "0")}`,
      });
    }

    let running = 0;
    let mostAtOnce = 0;

    t.fetchRate.mockImplementation(async (_base, _quote, date) => {
      running++;
      mostAtOnce = Math.max(mostAtOnce, running);
      await new Promise((resolve) => setTimeout(resolve, 10));
      running--;

      return { rate: "1.1", date };
    });

    await setHomeCurrency("USD");

    expect(t.fetchRate).toHaveBeenCalledTimes(12);
    expect(mostAtOnce).toBe(10);
  });
});

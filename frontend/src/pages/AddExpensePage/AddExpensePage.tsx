import { useSearchParams } from "react-router";

import { BackLink } from "@/components/BackLink/index.ts";
import { ExpenseForm } from "@/components/ExpenseForm/index.ts";
import { isMonth } from "@/lib/month.ts";

export function AddExpensePage() {
  const [searchParams] = useSearchParams();
  // The month the list was showing
  const month = searchParams.get("month") ?? "";

  return (
    <section className="max-w-xl" aria-labelledby="page-title">
      <BackLink to={isMonth(month) ? `/expenses?month=${month}` : "/expenses"}>
        Expenses
      </BackLink>

      <header className="mt-3 mb-6">
        <title>Add expense - ForexLedger</title>
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Add expense
        </h1>
        <p className="mt-1.5 text-muted">
          Recorded in the currency it was paid in.
        </p>
      </header>

      <div className="rounded-control border border-border bg-surface p-5 shadow-card md:p-7">
        <ExpenseForm />
      </div>
    </section>
  );
}

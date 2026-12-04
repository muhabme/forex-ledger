import { Link } from "react-router";

import { AddExpenseForm } from "@/components/AddExpenseForm/index.ts";

export function AddExpensePage() {
  return (
    <section className="max-w-xl" aria-labelledby="page-title">
      <Link
        to="/expenses"
        className="text-sm font-semibold text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-secondary"
      >
        Back to Expenses
      </Link>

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
        <AddExpenseForm />
      </div>
    </section>
  );
}

import { AddExpenseForm } from "@/components/AddExpenseForm/index.ts";
import { HealthGate } from "@/components/HealthGate/index.ts";
import { HomeCurrencyGate } from "@/components/HomeCurrencyGate/index.ts";
import { Logo } from "@/components/Logo/index.ts";

function App() {
  return (
    <HealthGate>
      <HomeCurrencyGate>
        <header className="sticky top-0 z-10 bg-primary text-background">
          <div className="mx-auto flex h-14 w-full max-w-5xl items-center px-4 md:px-8">
            <a className="inline-flex items-center gap-2.5" href="/">
              <Logo className="size-7" />
              <span className="font-heading text-lg font-bold tracking-[-0.01em]">
                ForexLedger
              </span>
            </a>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-12 md:px-8">
          <section className="max-w-xl" aria-labelledby="page-title">
            <header className="mb-6">
              <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
                Add expense
              </h1>
              <p className="mt-1.5 text-muted">
                Record a purchase in the currency you paid in.
              </p>
            </header>

            <div className="rounded-control border border-border bg-surface p-5 shadow-card md:p-7">
              <AddExpenseForm />
            </div>
          </section>
        </main>
      </HomeCurrencyGate>
    </HealthGate>
  );
}

export default App;

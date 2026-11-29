import { HealthGate } from "@/components/HealthGate/index.ts";
import { Logo } from "@/components/Logo/index.ts";

function App() {
  return (
    <HealthGate>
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

      <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-12 md:px-8" />
    </HealthGate>
  );
}

export default App;

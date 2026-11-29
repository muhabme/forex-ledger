import { HealthStatus } from "./components/HealthStatus.tsx";
import { Logo } from "./components/Logo.tsx";

function App() {
  return (
    <>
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
        <div className="max-w-xl rounded-control border border-border bg-surface p-4 shadow-card">
          <HealthStatus />
        </div>
      </main>
    </>
  );
}

export default App;

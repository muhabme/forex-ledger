import { Link, NavLink, Outlet } from "react-router";

import { Logo } from "@/components/Logo/index.ts";
import { cn } from "@/lib/cn.ts";

// "/" is only current on the dashboard itself, not on every page below it
const PAGES = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/expenses", label: "Expenses", end: false },
  { to: "/subscriptions", label: "Subscriptions", end: false },
];

export function AppLayout() {
  return (
    <>
      <header className="sticky top-0 z-10 bg-primary text-background">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-4 sm:gap-6 md:px-8">
          <Link className="inline-flex items-center gap-2.5" to="/">
            <Logo className="size-7" />
            {/* Phones only have room for the logo and the navigation */}
            <span className="sr-only font-heading text-lg font-bold tracking-[-0.01em] sm:not-sr-only">
              ForexLedger
            </span>
          </Link>

          <nav aria-label="Main">
            <ul className="flex gap-1">
              {PAGES.map(({ to, label, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        "inline-flex min-h-11 items-center rounded-control px-2 text-sm sm:px-3 font-semibold text-background/75 transition-colors hover:text-background focus-visible:outline-2 focus-visible:outline-accent",
                        isActive && "text-accent hover:text-accent",
                      )
                    }
                  >
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-12 md:px-8">
        <Outlet />
      </main>
    </>
  );
}

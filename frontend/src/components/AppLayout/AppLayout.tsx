import { Link, NavLink, Outlet } from "react-router";

import { Logo } from "@/components/Logo/index.ts";
import { cn } from "@/lib/cn.ts";

const PAGES = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/expenses", label: "Expenses", end: false },
];

export function AppLayout() {
  return (
    <>
      <header className="sticky top-0 z-10 bg-primary text-background">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-4 md:px-8">
          <Link className="inline-flex items-center gap-2.5" to="/">
            <Logo className="size-7" />
            <span className="font-heading text-lg font-bold tracking-[-0.01em]">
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
                        "inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-background/75 transition-colors hover:text-background focus-visible:outline-2 focus-visible:outline-accent",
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

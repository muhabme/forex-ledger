import { Link, NavLink, Outlet } from "react-router";

import { Logo } from "@/components/Logo/index.ts";
import { cn } from "@/lib/cn.ts";

const PAGES = [
  { to: "/", label: "Dashboard" },
  { to: "/expenses", label: "Expenses" },
  { to: "/subscriptions", label: "Subscriptions" },
];

function navLinkClasses({ isActive }: { isActive: boolean }) {
  return cn(
    "inline-flex min-h-11 items-center rounded-control px-1.5 text-sm font-semibold text-background/75 transition-colors hover:text-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-3",
    isActive && "text-accent hover:text-accent",
  );
}

export function AppLayout() {
  return (
    <>
      <header className="sticky top-0 z-10 bg-primary text-background">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4 sm:gap-6 md:px-8">
          <Link className="inline-flex items-center gap-2.5" to="/">
            <Logo className="size-7" />
            <span className="sr-only font-heading text-lg font-bold tracking-[-0.01em] sm:not-sr-only">
              ForexLedger
            </span>
          </Link>

          {/* Narrower phones scroll the links rather than the page */}
          <nav aria-label="Main" className="min-w-0 overflow-x-auto">
            <ul className="flex gap-0.5 sm:gap-1">
              {PAGES.map(({ to, label }) => (
                <li key={to}>
                  <NavLink to={to} className={navLinkClasses}>
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <NavLink
            to="/settings"
            aria-label="Settings"
            title="Settings"
            // The negative margin undoes the padding, so the gear itself lines up
            // with the page's right edge
            className={(state) =>
              cn(navLinkClasses(state), "-mr-1.5 ml-auto sm:-mr-3")
            }
          >
            <GearIcon />
          </NavLink>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-12 md:px-8">
        <Outlet />
      </main>
    </>
  );
}

function GearIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 256 256"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="16"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="128" cy="128" r="40" />
      <path d="M41.43,178.09A99.14,99.14,0,0,1,31.36,153.8l16.78-21a81.59,81.59,0,0,1,0-9.64l-16.77-21a99.43,99.43,0,0,1,10.05-24.3l26.71-3a81,81,0,0,1,6.81-6.81l3-26.7A99.14,99.14,0,0,1,102.2,31.36l21,16.78a81.59,81.59,0,0,1,9.64,0l21-16.77a99.43,99.43,0,0,1,24.3,10.05l3,26.71a81,81,0,0,1,6.81,6.81l26.7,3a99.14,99.14,0,0,1,10.07,24.29l-16.78,21a81.59,81.59,0,0,1,0,9.64l16.77,21a99.43,99.43,0,0,1-10,24.3l-26.71,3a81,81,0,0,1-6.81,6.81l-3,26.7a99.14,99.14,0,0,1-24.29,10.07l-21-16.78a81.59,81.59,0,0,1-9.64,0l-21,16.77a99.43,99.43,0,0,1-24.3-10l-3-26.71a81,81,0,0,1-6.81-6.81Z" />
    </svg>
  );
}

import { Link, NavLink, Outlet } from "react-router";

import { Logo } from "@/components/Logo/index.ts";
import { cn } from "@/lib/cn.ts";

// "/" is only current on the dashboard itself, not on every page below it
const PAGES = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/expenses", label: "Expenses", end: false },
  { to: "/subscriptions", label: "Subscriptions", end: false },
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
            {/* Phones only have room for the logo and the navigation */}
            <span className="sr-only font-heading text-lg font-bold tracking-[-0.01em] sm:not-sr-only">
              ForexLedger
            </span>
          </Link>

          {/* Narrower phones scroll the links rather than the page */}
          <nav aria-label="Main" className="min-w-0 overflow-x-auto">
            <ul className="flex gap-0.5 sm:gap-1">
              {PAGES.map(({ to, label, end }) => (
                <li key={to}>
                  <NavLink to={to} end={end} className={navLinkClasses}>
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

// A plain gear, drawn like the logo's icon
function GearIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 256 256"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="16"
      strokeLinejoin="round"
    >
      <path d="M106,47 L111,21 L145,21 L150,47 L170,55 L192,41 L215,64 L201,86 L209,106 L235,111 L235,145 L209,150 L201,170 L215,192 L192,215 L170,201 L150,209 L145,235 L111,235 L106,209 L86,201 L64,215 L41,192 L55,170 L47,150 L21,145 L21,111 L47,106 L55,86 L41,64 L64,41 L86,55 Z" />
      <circle cx="128" cy="128" r="36" />
    </svg>
  );
}

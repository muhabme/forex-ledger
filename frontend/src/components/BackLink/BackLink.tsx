import type { ReactNode } from "react";
import { Link } from "react-router";

// A small link above a page's title, back to where the page was opened from
export function BackLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="text-sm font-semibold text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-secondary"
    >
      ← {children}
    </Link>
  );
}

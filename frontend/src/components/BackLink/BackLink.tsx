import type { ReactNode } from "react";
import { Link } from "react-router";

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
      Back to {children}
    </Link>
  );
}

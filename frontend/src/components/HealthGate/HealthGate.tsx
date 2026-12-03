import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useState } from "react";

import { Button } from "@/components/Button/index.ts";
import { Logo } from "@/components/Logo/index.ts";
import { cn } from "@/lib/cn.ts";
import { ApiError } from "@/network/client/api-client.ts";
import { healthQueryOptions } from "@/network/queries/health.ts";

// Full-screen dark layer for the connecting, error and fading states
const OVERLAY_CLASSES = cn(
  "fixed inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-primary p-6 text-center text-background",
);

function describeError(error: Error): string {
  // The back end answers 503 when it is running but can't reach MongoDB
  if (error instanceof ApiError && error.status === 503) {
    return "The server is running but cannot reach its database.";
  }

  return "The server cannot be reached.";
}

// Renders the app once the API and its database answer. Until then a
// connecting or error overlay covers the screen, so no page loads its data
// from an API that isn't there
export function HealthGate({ children }: { children: ReactNode }) {
  const { isSuccess, error, isFetching, refetch } = useQuery(
    healthQueryOptions.check(),
  );
  const [hasFadedOut, setHasFadedOut] = useState(false);

  if (isSuccess) {
    return (
      <>
        {children}
        {/* The app is already rendered underneath while the overlay fades away */}
        {hasFadedOut ? null : (
          <div
            className={cn(
              OVERLAY_CLASSES,
              "pointer-events-none animate-fade-out motion-reduce:[animation-duration:1ms]",
            )}
            aria-hidden="true"
            data-testid="health-gate-fading-overlay"
            onAnimationEnd={() => {
              setHasFadedOut(true);
            }}
          >
            <Logo className="size-12" />
          </div>
        )}
      </>
    );
  }

  if (error) {
    return (
      <div className={OVERLAY_CLASSES} role="alert">
        <Logo className="size-12" />
        <h1 className="text-2xl">ForexLedger is unavailable</h1>
        <p className="max-w-104 text-background/80">
          {describeError(error)} Check that the back end is running, then try
          again.
        </p>
        {/* The default focus outline is too dark on the dark overlay */}
        <Button
          className="focus-visible:outline-accent"
          disabled={isFetching}
          onClick={() => {
            void refetch();
          }}
        >
          {isFetching ? "Retrying…" : "Try again"}
        </Button>
      </div>
    );
  }

  return (
    <div className={OVERLAY_CLASSES} role="status" aria-busy="true">
      <Logo className="size-12" />
      <span
        className="size-6 animate-spin rounded-full border-2 border-background/25 border-t-accent motion-reduce:animate-none"
        aria-hidden="true"
      />
      <p className="max-w-104 text-background/80">Connecting to ForexLedger…</p>
    </div>
  );
}

import type { UseMutationResult } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { Button } from "@/components/Button/index.ts";
import { ApiError } from "@/network/client/api-client.ts";

const DANGER_OUTLINE_CLASSES =
  "border border-danger bg-transparent text-danger hover:bg-danger/10";

interface ConfirmDeleteProps {
  // What is deleted, like "expense"
  noun: string;
  // Said after "This can't be undone."
  note?: string;
  mutation: UseMutationResult<void, Error, void>;
  onDeleted: () => void;
}

// Deleting asks first, in place, so a slip doesn't lose anything
export function ConfirmDelete({
  noun,
  note,
  mutation: { mutate, isPending, error, reset },
  onDeleted,
}: ConfirmDeleteProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const id = `delete-${noun}`;

  return (
    <div className="grid justify-items-start gap-4">
      <Button
        ref={toggleRef}
        className={DANGER_OUTLINE_CLASSES}
        aria-expanded={isConfirming}
        aria-controls={id}
        onClick={() => {
          setIsConfirming((current) => !current);
          reset();
        }}
      >
        Delete {noun}
      </Button>

      {isConfirming ? (
        <div
          id={id}
          role="group"
          aria-labelledby={`${id}-question`}
          className="w-full rounded-control border border-danger/40 bg-surface p-5"
        >
          <p id={`${id}-question`} className="font-semibold">
            Delete this {noun}?
          </p>
          <p className="mt-1 text-sm text-muted">
            This can't be undone.{note === undefined ? null : ` ${note}`}
          </p>

          {error === null ? null : (
            <p role="alert" className="mt-3 text-danger">
              {error instanceof ApiError && error.serverMessage !== undefined
                ? error.serverMessage
                : `Could not delete the ${noun}. Try again.`}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              className="bg-danger text-surface hover:bg-danger/90"
              disabled={isPending}
              onClick={() => {
                mutate(undefined, { onSuccess: onDeleted });
              }}
            >
              {isPending ? "Deleting…" : "Delete"}
            </Button>
            <Button
              className="border border-border-strong bg-transparent hover:bg-border/40"
              onClick={() => {
                setIsConfirming(false);
                reset();
                toggleRef.current?.focus();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

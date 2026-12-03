import { addMonths, currentMonth, formatMonth } from "@/lib/month.ts";

const ARROW_CLASSES =
  "inline-flex size-11 cursor-pointer items-center justify-center rounded-control border border-border-strong bg-surface text-primary transition-colors enabled:hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-not-allowed disabled:opacity-40";

interface MonthSwitcherProps {
  month: string;
  onMonthChange: (month: string) => void;
}

// Steps through months, never past the current one since expenses can't be
// in the future
export function MonthSwitcher({ month, onMonthChange }: MonthSwitcherProps) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        className={ARROW_CLASSES}
        aria-label="Previous month"
        onClick={() => {
          onMonthChange(addMonths(month, -1));
        }}
      >
        <Chevron direction="left" />
      </button>
      <p
        className="min-w-36 text-center font-heading text-lg font-bold"
        aria-live="polite"
      >
        {formatMonth(month)}
      </p>
      <button
        type="button"
        className={ARROW_CLASSES}
        aria-label="Next month"
        disabled={month >= currentMonth()}
        onClick={() => {
          onMonthChange(addMonths(month, 1));
        }}
      >
        <Chevron direction="right" />
      </button>
    </div>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg className="size-4" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d={direction === "left" ? "M10 4l-4 4 4 4" : "M6 4l4 4-4 4"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

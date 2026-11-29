import { cn } from "../lib/cn.ts";

export function Logo({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center justify-center rounded-[25%] bg-accent",
        className,
      )}
    >
      <span className="size-[68.75%] bg-primary mask-[url(/logo.svg)] mask-contain mask-center mask-no-repeat" />
    </span>
  );
}

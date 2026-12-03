import type { ComponentProps } from "react";

import { cn } from "@/lib/cn.ts";

export type ButtonProps = ComponentProps<"button">;

// The main action button. Every native button prop (and ref) goes to the
// <button>, and type defaults to "button" so it only submits when asked to
export function Button({
  type = "button",
  className,
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      {...buttonProps}
      type={type}
      className={cn(
        "min-h-11 cursor-pointer rounded-control bg-accent px-5 py-2 font-semibold text-primary transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-secondary disabled:cursor-progress disabled:opacity-70",
        className,
      )}
    />
  );
}

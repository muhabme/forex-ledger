import type { ComponentProps } from "react";

import { cn } from "@/lib/cn.ts";

import { BUTTON_CLASSES } from "./button-classes.ts";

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
      className={cn(BUTTON_CLASSES, className)}
    />
  );
}

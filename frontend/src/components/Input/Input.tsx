import type { ComponentProps, ReactNode } from "react";

import type { FieldProps } from "@/components/Field/index.ts";
import { CONTROL_CLASSES, Field } from "@/components/Field/index.ts";
import { cn } from "@/lib/cn.ts";

export type InputProps = Omit<ComponentProps<"input">, "children"> &
  Pick<FieldProps, "label" | "hint" | "error"> & {
    /** Shown inside the right edge of the field, e.g. a unit or currency code. */
    suffix?: ReactNode;
    /** Classes for the wrapper around the label, input, hint and error. */
    fieldClassName?: string;
  };

/** A labelled text input. Every native input prop (and `ref`) goes to the `<input>`. */
export function Input({
  id,
  label,
  hint,
  error,
  suffix,
  className,
  fieldClassName,
  ...inputProps
}: InputProps) {
  const hasSuffix = suffix !== undefined;

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={fieldClassName}
    >
      {(control) => (
        <div className="relative">
          <input
            {...control}
            {...inputProps}
            className={cn(CONTROL_CLASSES, hasSuffix && "pr-16", className)}
          />
          {hasSuffix ? (
            <span
              className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm font-semibold text-muted"
              aria-hidden="true"
            >
              {suffix}
            </span>
          ) : null}
        </div>
      )}
    </Field>
  );
}

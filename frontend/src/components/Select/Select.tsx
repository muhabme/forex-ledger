import type { ComponentProps } from "react";

import type { FieldProps } from "@/components/Field/index.ts";
import { CONTROL_CLASSES, Field } from "@/components/Field/index.ts";
import { cn } from "@/lib/cn.ts";

export interface SelectOption {
  value: string;
  label: string;
}

export type SelectProps = Omit<ComponentProps<"select">, "children"> &
  Pick<FieldProps, "label" | "hint" | "error"> & {
    options: readonly SelectOption[];
    placeholder?: string;
  };

export function Select({
  id,
  label,
  hint,
  error,
  options,
  placeholder,
  className,
  ...selectProps
}: SelectProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(control) => (
        <div className="relative">
          <select
            {...control}
            {...selectProps}
            className={cn(CONTROL_CLASSES, "appearance-none pr-10", className)}
          >
            {placeholder === undefined ? null : (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <svg
            className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path
              d="M4 6l4 4 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </Field>
  );
}

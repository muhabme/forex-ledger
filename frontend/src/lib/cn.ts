import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Joins class names and skips falsy ones. When Tailwind classes conflict, the
// later one wins
export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}

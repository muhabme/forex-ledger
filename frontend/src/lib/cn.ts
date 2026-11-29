import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// clsx + tailwind-merge, the later class wins on conflicts
export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}

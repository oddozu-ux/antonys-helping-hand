import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Join Tailwind class names, resolving conflicting utilities.
 * Used by every shadcn/ui component in components/ui and the shared site
 * components in components/site.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

import { ApiError } from "@/api/client/api-client.ts";

// "categoryId must be ..." -> "Category must be ..." under that field
export function toFieldErrors<Field extends string>(
  error: Error,
  labels: Record<Field, string>,
): Partial<Record<Field, string>> {
  if (!(error instanceof ApiError)) {
    return {};
  }

  const fieldErrors: Partial<Record<Field, string>> = {};

  for (const [property, message] of Object.entries(error.fieldErrors)) {
    if (property in labels) {
      const field = property as Field;

      fieldErrors[field] = message.startsWith(field)
        ? labels[field] + message.slice(field.length)
        : message;
    }
  }

  return fieldErrors;
}

// Errors that aren't about one field, like a missing exchange rate, or null
// when the fields show them
export function describeSaveError(
  error: Error,
  labels: Record<string, string>,
  fallback: string,
): string | null {
  if (Object.keys(toFieldErrors(error, labels)).length > 0) {
    return null;
  }

  return error instanceof ApiError && error.serverMessage !== undefined
    ? error.serverMessage
    : fallback;
}

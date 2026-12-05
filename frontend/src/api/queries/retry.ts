import { ApiError } from "@/api/client/api-client.ts";

// Same 3 retries as TanStack Query's default
export function retryUnlessNotFound(failureCount: number, error: Error) {
  return (
    !(error instanceof ApiError && error.status === 404) && failureCount < 3
  );
}

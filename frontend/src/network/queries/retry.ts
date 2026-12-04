import { ApiError } from "@/network/client/api-client.ts";

// Asking again won't bring back something that was deleted
export function retryUnlessNotFound(failureCount: number, error: Error) {
  return (
    !(error instanceof ApiError && error.status === 404) && failureCount < 3
  );
}

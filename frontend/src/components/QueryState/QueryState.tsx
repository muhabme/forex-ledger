import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

interface QueryStateProps<TData> {
  query: UseQueryResult<TData>;
  loading: string;
  error: string;
  children: (data: TData) => ReactNode;
}

export function QueryState<TData>({
  query,
  loading,
  error,
  children,
}: QueryStateProps<TData>) {
  if (query.isPending) {
    return <p className="text-muted">{loading}</p>;
  }

  // After a failed reload the old data is still there, so keep showing it
  if (query.data === undefined) {
    return (
      <p role="alert" className="text-danger">
        {error}
      </p>
    );
  }

  return children(query.data);
}

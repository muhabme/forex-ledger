import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

interface QueryStateProps<TData> {
  query: UseQueryResult<TData>;
  loading: string;
  error: string;
  children: (data: TData) => ReactNode;
}

// Shows the query's loading or error message, or renders its data once loaded
export function QueryState<TData>({
  query,
  loading,
  error,
  children,
}: QueryStateProps<TData>) {
  if (query.isPending) {
    return <p className="text-muted">{loading}</p>;
  }

  if (query.isError) {
    return (
      <p role="alert" className="text-danger">
        {error}
      </p>
    );
  }

  return children(query.data);
}

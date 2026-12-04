import { useSearchParams } from "react-router";

import { currentMonth, isMonth } from "@/lib/month.ts";

export function useMonthParam(): [string, (month: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("month") ?? "";

  return [
    isMonth(requested) ? requested : currentMonth(),
    (month) => {
      setSearchParams({ month });
    },
  ];
}

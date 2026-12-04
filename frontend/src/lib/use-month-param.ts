import { useSearchParams } from "react-router";

import { currentMonth, isMonth } from "@/lib/month.ts";

// The month in the URL's ?month=, so reloading and going back keep it. A
// missing or broken one is the current month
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

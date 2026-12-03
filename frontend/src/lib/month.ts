// Months are YYYY-MM, like the API's month parameter

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isMonth(text: string): boolean {
  return MONTH_PATTERN.test(text);
}

// The current month in the user's time zone
export function currentMonth(): string {
  return new Date().toLocaleDateString("en-CA").slice(0, 7);
}

// "2026-12" moved by 1 is "2027-01", by -1 is "2026-11"
export function addMonths(month: string, months: number): string {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;

  return new Date(Date.UTC(year, monthIndex + months, 1))
    .toISOString()
    .slice(0, 7);
}

// "2026-11" -> "November 2026"
export function formatMonth(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Calendar days (YYYY-MM-DD) are stored as midnight UTC, so a day stays the
// same day in every time zone.

/** "2026-11-20" -> 2026-11-20T00:00:00.000Z */
export function toUtcDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

/** 2026-11-20T00:00:00.000Z -> "2026-11-20" */
export function fromUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

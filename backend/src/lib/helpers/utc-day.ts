// Days are stored as midnight UTC, the same day in every time zone

// "2026-11-20" -> 2026-11-20T00:00:00.000Z
export function toUtcDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

// 2026-11-20T00:00:00.000Z -> "2026-11-20"
export function fromUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function monthRange(month: string): { start: Date; end: Date } {
  const start = toUtcDay(`${month}-01`);
  const end = new Date(start);

  end.setUTCMonth(end.getUTCMonth() + 1);

  return { start, end };
}

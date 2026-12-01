// Helpers for "YYYY-MM-DD" date strings, computed in UTC so time zones never shift a day.

const DAY_MS = 86_400_000;

function toTime(date: string) {
  return Date.parse(date + "T00:00:00Z");
}

export function addDays(date: string, n: number): string {
  return new Date(toTime(date) + n * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toTime(to) - toTime(from)) / DAY_MS);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isValidDate(s: string | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toTime(s));
}

export function formatDate(date: string): string {
  return new Date(toTime(date)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

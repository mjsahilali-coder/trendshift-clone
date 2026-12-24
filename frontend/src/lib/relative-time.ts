const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;

export function parseDateValue(
  value: string | number | Date | null | undefined
): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function unitDistance(diffMs: number, from: Date, to: Date): string {
  const seconds = Math.round(diffMs / 1000);
  if (seconds < 5) return "less than 5 seconds";
  if (seconds < 10) return "less than 10 seconds";
  if (seconds < 20) return "less than 20 seconds";
  if (seconds < 40) return "half a minute";
  if (seconds < 60) return "less than a minute";

  const minutes = Math.round(seconds / 60);
  if (minutes < 2) return "1 minute";
  if (minutes < 45) return `${minutes} minutes`;
  if (minutes < 90) return "about 1 hour";
  if (minutes < 1440) return `about ${Math.round(minutes / 60)} hours`;
  if (minutes < 2520) return "1 day";
  if (minutes < 43_200) return `${Math.round(minutes / 1440)} days`;
  if (minutes < 86_400) {
    const months = Math.round(minutes / 43_200);
    return months <= 1 ? "about 1 month" : `about ${months} months`;
  }

  let months =
    (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (months < 1) {
    const days = Math.round(diffMs / DAY);
    return days <= 45 ? "about 1 month" : "2 months";
  }
  if (months < 12) {
    if (months === 1) return "about 1 month";
    if (months > 11) return "about 1 year";
    return `${months} months`;
  }
  const years = Math.trunc(months / 12);
  const remainder = months % 12;
  if (remainder < 3) return `about ${years} ${years === 1 ? "year" : "years"}`;
  if (remainder < 9) return `over ${years} ${years === 1 ? "year" : "years"}`;
  return `almost ${years + 1} ${years === 0 ? "year" : "years"}`;
}

export function formatDistance(
  date: string | number | Date | null | undefined,
  baseDate: string | number | Date = Date.now()
): string | null {
  const from = parseDateValue(date);
  const to = parseDateValue(baseDate);
  if (!from || !to) return null;
  const diffMs = Math.abs(to.getTime() - from.getTime());
  if (diffMs < 1000) return "less than 5 seconds";
  if (diffMs < MINUTE) {
    const seconds = Math.round(diffMs / 1000);
    if (seconds < 5) return "less than 5 seconds";
  }
  return unitDistance(diffMs, from, to);
}

export function formatDistanceToNow(
  date: string | number | Date | null | undefined,
  baseDate: string | number | Date = Date.now()
): string | null {
  const distance = formatDistance(date, baseDate);
  if (!distance) return null;
  return `${distance} ago`;
}

export function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

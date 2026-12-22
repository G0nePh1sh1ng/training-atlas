const DAY_MS = 86_400_000;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/** Whole days since the epoch for a YYYY-MM-DD day. */
export function dayNumber(day: string): number {
  return Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
}

export function dayFromNumber(value: number): string {
  return new Date(value * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

/** 0 = Monday. */
export function weekdayIndex(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** Monday-based week number, stable across years. */
export function weekNumber(day: string): number {
  return Math.floor((dayNumber(day) + 3) / 7);
}

export function monthIndex(day: string): number {
  return Number(day.slice(5, 7)) - 1;
}

export function monthName(index: number): string {
  return MONTHS[index] ?? "";
}

export function formatDay(day: string, style: "short" | "long" = "short"): string {
  const month = monthName(monthIndex(day));
  const date = Number(day.slice(8, 10));
  return style === "long"
    ? `${WEEKDAYS[weekdayIndex(day)]}, ${month} ${date}`
    : `${month.slice(0, 3)} ${date}`;
}

/** Splits an instant into the athlete's local calendar day and hour. */
export function toLocalDay(
  instant: string,
  timeZone: string,
): { day: string; hour: number } | null {
  const time = Date.parse(instant);
  if (!Number.isFinite(time)) {
    return null;
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(time);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    day: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
  };
}

export type Unit = "kg" | "lb";

const LB_PER_KG = 2.2046226218;

export function toUnit(kg: number, unit: Unit): number {
  return unit === "lb" ? kg * LB_PER_KG : kg;
}

/** Loads round to the nearest half, which hides kg-to-lb storage noise. */
export function formatWeight(kg: number, unit: Unit): string {
  const value = Math.round(toUnit(kg, unit) * 2) / 2;
  return `${value.toLocaleString("en-US")} ${unit}`;
}

/** Estimates and differences of estimates: whole numbers only, no false precision. */
export function formatEstimate(kg: number, unit: Unit): string {
  return `${Math.round(toUnit(kg, unit)).toLocaleString("en-US")} ${unit}`;
}

export function formatCount(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}

export function formatHour(hour: number): string {
  if (hour === 0 || hour === 24) {
    return "midnight";
  }
  return hour === 12 ? "noon" : `${hour % 12} ${hour < 12 ? "am" : "pm"}`;
}

/** The full-size plate people count in: 20 kg, or 45 lb. */
export function plateSize(unit: Unit): number {
  return unit === "lb" ? 45 : 20;
}

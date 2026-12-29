import { dayFromNumber, dayNumber, monthIndex, monthName } from "@/lib/atlas/dates";

export interface Range {
  from: number;
  to: number;
}

/** 0 to 1: the left edge of a day within the range. */
export function fraction(range: Range, day: number): number {
  return (day - range.from) / (range.to - range.from + 1);
}

export function dayAt(range: Range, share: number): number {
  const day = range.from + Math.floor(share * (range.to - range.from + 1));
  return Math.min(range.to, Math.max(range.from, day));
}

export interface Tick {
  day: number;
  label: string;
  year: boolean;
}

/** Month starts, thinned until the labels have room. January always shows its year. */
export function monthTicks(range: Range, width: number): Tick[] {
  const first = dayFromNumber(range.from);
  const months = (range.to - range.from) / 30.4;
  const room = Math.max(2, width / 46);
  const step = [1, 2, 3, 6, 12].find((size) => months / size <= room) ?? 12;
  const every = step === 12 ? Math.max(1, Math.ceil(months / 12 / room)) : 1;
  const ticks: Tick[] = [];
  let year = Number(first.slice(0, 4));
  let month = monthIndex(first);
  for (;;) {
    const day = dayNumber(`${year}-${String(month + 1).padStart(2, "0")}-01`);
    if (day > range.to) {
      return ticks;
    }
    if (day >= range.from && month % step === 0 && (month > 0 || year % every === 0)) {
      ticks.push({
        day,
        label: month === 0 ? String(year) : monthName(month).slice(0, 3),
        year: month === 0,
      });
    }
    month += 1;
    if (month === 12) {
      month = 0;
      year += 1;
    }
  }
}

/** Round axis values that cover the data without starting from zero. */
export function valueTicks(low: number, high: number, count = 4): number[] {
  const rough = Math.max(1, high - low) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10]
    .map((size) => size * power)
    .find((size) => size >= rough)!;
  const ticks: number[] = [];
  for (let value = Math.floor(low / step) * step; ; value += step) {
    ticks.push(value);
    if (value >= high) {
      return ticks;
    }
  }
}

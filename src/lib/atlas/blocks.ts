import { BANDS, identityOf, type BandCounts, type Identity } from "./bands";

/** Two weeks without a workout is a break. */
export const BREAK_DAYS = 14;
const MIN_BLOCK_WEEKS = 4;

export interface Block {
  id: string;
  kind: "block" | "break";
  /** Counts training blocks only; 0 for breaks. */
  number: number;
  from: number;
  to: number;
  identity: Identity;
  setsPerWeek: number;
}

export interface WeekMix {
  bands: BandCounts;
  sets: number;
}

/**
 * Splits a history into training blocks. Breaks always split. Between breaks,
 * optimal partitioning finds the weeks where rep mix or volume changed for good.
 */
export function findBlocks(
  trainingDays: number[],
  start: number,
  weeks: WeekMix[],
): Block[] {
  if (trainingDays.length === 0) {
    return [];
  }
  const blocks: Block[] = [];
  let number = 0;
  let from = trainingDays[0]!;
  for (let index = 1; index <= trainingDays.length; index += 1) {
    const previous = trainingDays[index - 1]!;
    const next = trainingDays[index];
    if (next !== undefined && next - previous <= BREAK_DAYS) {
      continue;
    }
    for (const [first, last] of partition(from, previous, start, weeks)) {
      number += 1;
      blocks.push({
        id: `block-${number}`,
        kind: "block",
        number,
        from: first,
        to: last,
        ...describe(first, last, start, weeks),
      });
    }
    if (next !== undefined) {
      blocks.push({
        id: `break-${previous + 1}`,
        kind: "break",
        number: 0,
        from: previous + 1,
        to: next - 1,
        identity: "none",
        setsPerWeek: 0,
      });
      from = next;
    }
  }
  return blocks;
}

function describe(from: number, to: number, start: number, weeks: WeekMix[]) {
  const bands: BandCounts = [0, 0, 0];
  let sets = 0;
  for (let week = weekOf(from, start); week <= weekOf(to, start); week += 1) {
    BANDS.forEach((_, band) => (bands[band]! += weeks[week]!.bands[band]!));
    sets += weeks[week]!.sets;
  }
  return {
    identity: identityOf(bands),
    setsPerWeek: sets / Math.max(1, (to - from + 1) / 7),
  };
}

function weekOf(day: number, start: number): number {
  return Math.floor((day - start) / 7);
}

/** Exact least-cost split of one unbroken run, in day ranges. */
function partition(
  from: number,
  to: number,
  start: number,
  weeks: WeekMix[],
): Array<[number, number]> {
  const firstWeek = weekOf(from, start);
  const count = weekOf(to, start) - firstWeek + 1;
  if (count < MIN_BLOCK_WEEKS * 2) {
    return [[from, to]];
  }
  const run = weeks.slice(firstWeek, firstWeek + count);
  const typical = median(run.map((week) => week.sets).filter((sets) => sets > 0)) || 1;
  const points: number[][] = [];
  for (const week of run) {
    const total = week.bands[0] + week.bands[1] + week.bands[2];
    points.push([
      // An empty week says nothing about rep mix, so it repeats the week before.
      ...(total > 0
        ? week.bands.map((sets) => sets / total)
        : (points.at(-1)?.slice(0, 3) ?? [1 / 3, 1 / 3, 1 / 3])),
      0.3 * Math.min(2, week.sets / typical),
    ]);
  }

  // Noise is read from week-to-week jumps, so steady lifters get few blocks.
  const jumps = points
    .slice(1)
    .map((point, index) => distance(point, points[index]!) / 2);
  const penalty = Math.max(0.12, 4 * median(jumps) * Math.log(count));

  const sums = [[0, 0, 0, 0]];
  const squares = [0];
  points.forEach((point, index) => {
    sums.push(point.map((value, axis) => sums[index]![axis]! + value));
    squares.push(
      squares[index]! + point.reduce((total, value) => total + value ** 2, 0),
    );
  });
  const cost = (left: number, right: number) => {
    const length = right - left;
    const spread = sums[right]!.reduce(
      (total, value, axis) => total + (value - sums[left]![axis]!) ** 2,
      0,
    );
    return squares[right]! - squares[left]! - spread / length;
  };

  const best = new Array<number>(count + 1).fill(Number.POSITIVE_INFINITY);
  const previous = new Array<number>(count + 1).fill(0);
  best[0] = -penalty;
  for (let right = MIN_BLOCK_WEEKS; right <= count; right += 1) {
    for (let left = 0; left <= right - MIN_BLOCK_WEEKS; left += 1) {
      const total = best[left]! + cost(left, right) + penalty;
      if (total < best[right]!) {
        best[right] = total;
        previous[right] = left;
      }
    }
  }

  const ranges: Array<[number, number]> = [];
  for (let right = count; right > 0; right = previous[right]!) {
    const left = previous[right]!;
    ranges.unshift([
      Math.max(from, start + (firstWeek + left) * 7),
      Math.min(to, start + (firstWeek + right) * 7 - 1),
    ]);
  }
  return ranges;
}

function distance(left: number[], right: number[]): number {
  return left.reduce((total, value, axis) => total + (value - right[axis]!) ** 2, 0);
}

function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((left, right) => left - right);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

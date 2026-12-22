import { calculateVolumeKg, estimateOneRepMax } from "@/lib/analytics/metrics";
import {
  dayFromNumber,
  dayNumber,
  daysBetween,
  monthIndex,
  weekdayIndex,
  weekNumber,
} from "./dates";
import {
  GROUPS,
  type BlockComparison,
  type DayCell,
  type Gap,
  type Group,
  type GroupDrought,
  type LiftPoint,
  type LiftYear,
  type PersonalRecord,
  type PrKind,
  type TrainingExercise,
  type TrainingWorkout,
  type WeekPattern,
  type YearReview,
} from "./types";

/** Rep-max formulas drift badly on long sets, so those never set an estimated max. */
export const MAX_REPS_FOR_ESTIMATE = 12;
const MIN_GAP_DAYS = 9;
const MIN_DROUGHT_DAYS = 14;
const EPSILON = 0.01;

interface SessionBest {
  heaviest: { weightKg: number; reps: number } | null;
  estimated: LiftPoint | null;
  mostReps: number | null;
}

export function availableYears(workouts: TrainingWorkout[]): number[] {
  return [...new Set(workouts.map((workout) => Number(workout.day.slice(0, 4))))].sort(
    (left, right) => right - left,
  );
}

function sessionBest(exercises: TrainingExercise[], day: string): SessionBest {
  const best: SessionBest = { heaviest: null, estimated: null, mostReps: null };
  for (const exercise of exercises) {
    if (exercise.load !== "weighted" && exercise.load !== "bodyweight") {
      continue;
    }
    for (const set of exercise.sets) {
      if (set.type === "warmup" || !set.reps || set.reps < 1) {
        continue;
      }
      const weight = set.weightKg ?? 0;
      if (weight > 0) {
        if (
          !best.heaviest ||
          weight > best.heaviest.weightKg ||
          (weight === best.heaviest.weightKg && set.reps > best.heaviest.reps)
        ) {
          best.heaviest = { weightKg: weight, reps: set.reps };
        }
        // Added load alone says little about a bodyweight lift's true max.
        if (exercise.load === "weighted" && set.reps <= MAX_REPS_FOR_ESTIMATE) {
          const e1rmKg = estimateOneRepMax(weight, set.reps);
          if (e1rmKg !== null && e1rmKg > (best.estimated?.e1rmKg ?? 0)) {
            best.estimated = { day, e1rmKg, weightKg: weight, reps: set.reps };
          }
        }
      } else if (exercise.load === "bodyweight") {
        best.mostReps = Math.max(best.mostReps ?? 0, set.reps);
      }
    }
  }
  return best;
}

function exercisesByLift(workout: TrainingWorkout): Map<string, TrainingExercise[]> {
  const lifts = new Map<string, TrainingExercise[]>();
  for (const exercise of workout.exercises) {
    const known = lifts.get(exercise.key);
    if (known) {
      known.push(exercise);
    } else {
      lifts.set(exercise.key, [exercise]);
    }
  }
  return lifts;
}

/**
 * Walks the full history in order. The first session of a lift is its baseline,
 * never a record, so a new exercise does not flood the timeline.
 */
export function findPersonalRecords(workouts: TrainingWorkout[]): PersonalRecord[] {
  const records: PersonalRecord[] = [];
  const standing = new Map<
    string,
    { weight: number | null; e1rm: number | null; reps: number | null; since: string }
  >();

  for (const workout of workouts) {
    for (const [key, exercises] of exercisesByLift(workout)) {
      const best = sessionBest(exercises, workout.day);
      if (!best.heaviest && best.mostReps === null) {
        continue;
      }
      const before = standing.get(key);
      if (!before) {
        standing.set(key, {
          weight: best.heaviest?.weightKg ?? null,
          e1rm: best.estimated?.e1rmKg ?? null,
          reps: best.mostReps,
          since: workout.day,
        });
        continue;
      }

      const kinds: PrKind[] = [];
      if (
        best.heaviest &&
        before.weight !== null &&
        best.heaviest.weightKg > before.weight + EPSILON
      ) {
        kinds.push("weight");
      }
      if (
        best.estimated &&
        before.e1rm !== null &&
        best.estimated.e1rmKg > before.e1rm + EPSILON
      ) {
        kinds.push("e1rm");
      }
      if (
        best.mostReps !== null &&
        before.reps !== null &&
        best.mostReps > before.reps
      ) {
        kinds.push("reps");
      }

      if (kinds.length > 0) {
        const lead = kinds.includes("e1rm") ? best.estimated : null;
        const loaded = lead ?? (kinds.includes("weight") ? best.heaviest : null);
        records.push({
          id: `${workout.id}:${key}`,
          day: workout.day,
          workoutId: workout.id,
          liftKey: key,
          liftName: exercises[0]?.name ?? key,
          kinds,
          weightKg: loaded?.weightKg ?? null,
          reps: loaded?.reps ?? best.mostReps ?? 0,
          e1rmKg: lead?.e1rmKg ?? null,
          heaviest:
            kinds.includes("weight") && loaded?.weightKg === best.heaviest?.weightKg,
          previousWeightKg: before.weight,
          previousE1rmKg: before.e1rm,
          previousReps: before.reps,
          daysWaited: daysBetween(before.since, workout.day),
        });
      }

      standing.set(key, {
        weight: maxOrNull(before.weight, best.heaviest?.weightKg),
        e1rm: maxOrNull(before.e1rm, best.estimated?.e1rmKg),
        reps: maxOrNull(before.reps, best.mostReps),
        since: kinds.length > 0 ? workout.day : before.since,
      });
    }
  }
  return records;
}

function maxOrNull(
  left: number | null | undefined,
  right: number | null | undefined,
): number | null {
  if (left === null || left === undefined) {
    return right ?? null;
  }
  return right === null || right === undefined ? left : Math.max(left, right);
}

export function buildYearReview(
  history: TrainingWorkout[],
  year: number,
): YearReview | null {
  const ordered = [...history].sort((left, right) => left.day.localeCompare(right.day));
  const prefix = `${year}-`;
  const workouts = ordered.filter((workout) => workout.day.startsWith(prefix));
  const firstWorkout = workouts[0];
  const lastWorkout = workouts.at(-1);
  if (!firstWorkout || !lastWorkout) {
    return null;
  }

  const start = dayNumber(`${year}-01-01`);
  const length = dayNumber(`${year + 1}-01-01`) - start;
  const days: DayCell[] = Array.from({ length }, (_, index) => ({
    day: dayFromNumber(start + index),
    sets: emptyGroups(),
    totalSets: 0,
    prCount: 0,
    titles: [],
  }));
  const groupSets = emptyGroups();
  const monthly = Array.from({ length: 12 }, () => ({ workouts: 0, volumeKg: 0 }));
  const rhythm = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  let minutes = 0;
  let volumeKg = 0;

  for (const workout of workouts) {
    const cell = days[dayNumber(workout.day) - start]!;
    cell.titles.push(workout.title);
    for (const exercise of workout.exercises) {
      const sets = exercise.sets.filter((set) => set.type !== "warmup").length;
      cell.sets[exercise.group] += sets;
      cell.totalSets += sets;
      groupSets[exercise.group] += sets;
    }
    const volume = workoutVolumeKg(workout);
    const month = monthly[monthIndex(workout.day)]!;
    month.workouts += 1;
    month.volumeKg += volume;
    volumeKg += volume;
    minutes += workout.minutes ?? 0;
    rhythm[weekdayIndex(workout.day)]![workout.hour]! += 1;
  }

  const prs = findPersonalRecords(ordered).filter((pr) => pr.day.startsWith(prefix));
  for (const pr of prs) {
    days[dayNumber(pr.day) - start]!.prCount += 1;
  }

  const lifts = buildLifts(workouts);
  const signature = lifts.find((lift) => lift.points.length >= 3) ?? null;
  const standout =
    lifts
      .filter(
        (lift) =>
          lift.key !== signature?.key && lift.points.length >= 6 && lift.gainKg > 0,
      )
      // Weighs kilos and percent together: percent alone favours the lightest lifts.
      .sort(
        (left, right) => right.gainKg * right.gainPct - left.gainKg * left.gainPct,
      )[0] ?? (signature && signature.gainKg > 0 ? signature : null);

  return {
    year,
    workouts,
    days,
    firstIndex: dayNumber(firstWorkout.day) - start,
    lastIndex: dayNumber(lastWorkout.day) - start,
    totals: {
      workouts: workouts.length,
      activeDays: days.filter((cell) => cell.titles.length > 0).length,
      sets: GROUPS.reduce((sum, group) => sum + groupSets[group], 0),
      minutes,
      volumeKg,
    },
    groupSets,
    monthly,
    rhythm,
    prs,
    lifts,
    signature,
    standout,
    standoutRecord: standout
      ? (prs.find(
          (pr) => pr.liftKey === standout.key && pr.day === standout.best.day,
        ) ?? null)
      : null,
    gap: findLongestGap(workouts, prs),
    drought: findGroupDrought(workouts, groupSets),
    pattern: findWeekPattern(workouts, prs),
    blocks: compareBlocks(workouts, lifts),
  };
}

function emptyGroups(): Record<Group, number> {
  return { push: 0, pull: 0, legs: 0, other: 0 };
}

export function workoutVolumeKg(workout: TrainingWorkout): number {
  // Assisted weight is help, not load, so it never counts towards volume.
  return calculateVolumeKg(
    workout.exercises
      .filter(
        (exercise) => exercise.load === "weighted" || exercise.load === "bodyweight",
      )
      .map((exercise) => ({ muscles: [], sets: exercise.sets })),
  );
}

function buildLifts(workouts: TrainingWorkout[]): LiftYear[] {
  const lifts = new Map<
    string,
    { name: string; group: Group; sessions: number; points: LiftPoint[] }
  >();
  for (const workout of workouts) {
    for (const [key, exercises] of exercisesByLift(workout)) {
      const { estimated } = sessionBest(exercises, workout.day);
      if (!estimated) {
        continue;
      }
      const lift = lifts.get(key) ?? {
        name: exercises[0]!.name,
        group: exercises[0]!.group,
        sessions: 0,
        points: [],
      };
      lift.sessions += 1;
      lift.points.push(estimated);
      lifts.set(key, lift);
    }
  }
  return [...lifts.entries()]
    .map(([key, lift]) => {
      const first = lift.points[0]!;
      const best = lift.points.reduce((top, point) =>
        point.e1rmKg > top.e1rmKg ? point : top,
      );
      const gainKg = best.e1rmKg - first.e1rmKg;
      return { key, ...lift, first, best, gainKg, gainPct: gainKg / first.e1rmKg };
    })
    .sort(
      (left, right) =>
        right.sessions - left.sessions || right.best.e1rmKg - left.best.e1rmKg,
    );
}

function findLongestGap(
  workouts: TrainingWorkout[],
  prs: PersonalRecord[],
): Gap | null {
  let longest: { from: string; to: string; days: number } | null = null;
  for (let index = 1; index < workouts.length; index += 1) {
    const from = workouts[index - 1]!.day;
    const to = workouts[index]!.day;
    const days = daysBetween(from, to) - 1;
    if (days >= MIN_GAP_DAYS && days > (longest?.days ?? 0)) {
      longest = { from, to, days };
    }
  }
  if (!longest) {
    return null;
  }
  const { to } = longest;
  const inWindow = (day: string) => day >= to && daysBetween(to, day) < 30;
  return {
    ...longest,
    workoutsAfter: workouts.filter((workout) => inWindow(workout.day)).length,
    prsAfter: prs.filter((pr) => inWindow(pr.day)).length,
  };
}

/** A group the athlete normally trains that vanished while training carried on. */
function findGroupDrought(
  workouts: TrainingWorkout[],
  groupSets: Record<Group, number>,
): GroupDrought | null {
  const total = GROUPS.reduce((sum, group) => sum + groupSets[group], 0);
  let longest: GroupDrought | null = null;
  for (const group of ["push", "pull", "legs"] as const) {
    if (total === 0 || groupSets[group] / total < 0.1) {
      continue;
    }
    const trained = workouts.filter((workout) =>
      workout.exercises.some(
        (exercise) =>
          exercise.group === group &&
          exercise.sets.some((set) => set.type !== "warmup"),
      ),
    );
    for (let index = 1; index < trained.length; index += 1) {
      const from = trained[index - 1]!.day;
      const to = trained[index]!.day;
      const days = daysBetween(from, to) - 1;
      const otherWorkouts = workouts.filter(
        (workout) => workout.day > from && workout.day < to,
      ).length;
      if (
        days >= MIN_DROUGHT_DAYS &&
        otherWorkouts >= 5 &&
        days > (longest?.days ?? 0)
      ) {
        longest = { group, from, to, days, otherWorkouts };
      }
    }
  }
  return longest;
}

/**
 * Compares records per workout, not per week: a week with more workouts has more
 * chances to set a record, so a weekly count would prove nothing.
 */
function findWeekPattern(
  workouts: TrainingWorkout[],
  prs: PersonalRecord[],
): WeekPattern | null {
  const weeks = new Map<number, { workouts: number; prs: number }>();
  for (const workout of workouts) {
    const key = weekNumber(workout.day);
    const week = weeks.get(key) ?? { workouts: 0, prs: 0 };
    week.workouts += 1;
    weeks.set(key, week);
  }
  for (const pr of prs) {
    weeks.get(weekNumber(pr.day))!.prs += 1;
  }

  const all = [...weeks.values()];
  const counts = all.map((week) => week.workouts).sort((left, right) => left - right);
  const threshold = Math.max(2, counts[Math.floor(counts.length / 2)] ?? 0);
  const busy = all.filter((week) => week.workouts >= threshold);
  const quiet = all.filter((week) => week.workouts < threshold);
  if (busy.length < 6 || quiet.length < 6 || prs.length < 10) {
    return null;
  }
  const rate = (group: typeof all) =>
    group.reduce((sum, week) => sum + week.prs, 0) /
    group.reduce((sum, week) => sum + week.workouts, 0);
  const busyRate = rate(busy);
  const quietRate = rate(quiet);
  const larger = Math.max(busyRate, quietRate);
  const even = larger === 0 || Math.abs(busyRate - quietRate) / larger < 0.2;
  return {
    threshold,
    busyWeeks: busy.length,
    quietWeeks: quiet.length,
    busyRate,
    quietRate,
    verdict: even ? "even" : busyRate > quietRate ? "busy" : "quiet",
  };
}

function compareBlocks(
  workouts: TrainingWorkout[],
  lifts: LiftYear[],
): BlockComparison | null {
  const weeks = 8;
  const span = weeks * 7;
  const start = dayNumber(workouts[0]!.day);
  const end = dayNumber(workouts.at(-1)!.day);
  if (end - start + 1 < span * 2) {
    return null;
  }
  const window = (from: number, to: number) => {
    const inside = workouts.filter((workout) => {
      const day = dayNumber(workout.day);
      return day >= from && day <= to;
    });
    const sets = inside.reduce(
      (sum, workout) =>
        sum +
        workout.exercises.reduce(
          (count, exercise) =>
            count + exercise.sets.filter((set) => set.type !== "warmup").length,
          0,
        ),
      0,
    );
    return {
      from: dayFromNumber(from),
      to: dayFromNumber(to),
      workoutsPerWeek: inside.length / weeks,
      setsPerWeek: sets / weeks,
    };
  };
  const then = window(start, start + span - 1);
  const now = window(end - span + 1, end);
  const bestIn = (lift: LiftYear, from: string, to: string) =>
    lift.points
      .filter((point) => point.day >= from && point.day <= to)
      .reduce((best, point) => Math.max(best, point.e1rmKg), 0);
  const compared = lifts
    .map((lift) => ({
      key: lift.key,
      name: lift.name,
      thenKg: bestIn(lift, then.from, then.to),
      nowKg: bestIn(lift, now.from, now.to),
    }))
    .filter((lift) => lift.thenKg > 0 && lift.nowKg > 0)
    .slice(0, 4);
  return compared.length > 0 ? { weeks, then, now, lifts: compared } : null;
}

export interface Standing {
  prsSoFar: number;
  workoutsSoFar: number;
  volumeSoFarKg: number;
  bests: Array<{ lift: LiftYear; current: LiftPoint | null }>;
}

/** What was true on a given day: the state the timeline shows while scrubbing. */
export function standingOn(review: YearReview, index: number, liftCount = 6): Standing {
  const day = review.days[Math.min(Math.max(0, index), review.days.length - 1)]!.day;
  const done = review.workouts.filter((workout) => workout.day <= day);
  return {
    prsSoFar: review.prs.filter((pr) => pr.day <= day).length,
    workoutsSoFar: done.length,
    volumeSoFarKg: done.reduce((sum, workout) => sum + workoutVolumeKg(workout), 0),
    bests: review.lifts.slice(0, liftCount).map((lift) => ({
      lift,
      current: lift.points
        .filter((point) => point.day <= day)
        .reduce<LiftPoint | null>(
          (best, point) => (!best || point.e1rmKg > best.e1rmKg ? point : best),
          null,
        ),
    })),
  };
}

import { bandIndex, identityOf, type BandCounts, type Identity } from "./bands";
import { findBlocks, type Block, type WeekMix } from "./blocks";
import { dayNumber } from "./dates";
import {
  bestSession,
  findPlateaus,
  mergeSessions,
  type LiftSession,
  type Plateau,
} from "./lifts";
import { MUSCLE_COUNT, MUSCLES, muscleIndex, type Muscle } from "./muscles";
import type { TrainingExercise, TrainingWorkout } from "./types";

/** The body map and identity look back this many days, the shown day included. */
export const WINDOW_DAYS = 28;
/** A set counts in full for the main muscle and half for each assisting one. */
export const SECONDARY_SHARE = 0.5;

export interface Filter {
  muscle: Muscle | null;
  liftKey: string | null;
}

export interface Lift {
  key: string;
  name: string;
  muscles: Muscle[];
  sets: number;
  sessions: LiftSession[];
  plateaus: Plateau[];
}

export interface ExerciseOption {
  key: string;
  name: string;
  sets: number;
  muscles: Muscle[];
}

/** Everything about a history that no filter changes. */
export interface History {
  workouts: TrainingWorkout[];
  /** Monday of the first training week. All day values are epoch day numbers. */
  start: number;
  firstDay: number;
  lastDay: number;
  weekCount: number;
  blocks: Block[];
  exercises: ExerciseOption[];
  lifts: Lift[];
}

/** Filtered training as running totals, so any window is two lookups. */
export interface Slice {
  start: number;
  /** [day * MUSCLE_COUNT + muscle]: sets before that day. */
  muscleTotals: Float64Array;
  /** [day * 3 + band] */
  bandTotals: Float64Array;
  /** [day] */
  setTotals: Float64Array;
  days: number;
}

export function buildHistory(workouts: TrainingWorkout[]): History | null {
  const training = workouts.filter((workout) =>
    workout.exercises.some((exercise) => workingSets(exercise) > 0),
  );
  if (training.length === 0) {
    return null;
  }
  const days = [...new Set(training.map((workout) => dayNumber(workout.day)))].sort(
    (left, right) => left - right,
  );
  const firstDay = days[0]!;
  const lastDay = days.at(-1)!;
  const start = firstDay - ((firstDay + 3) % 7);
  const weekCount = Math.floor((lastDay - start) / 7) + 1;

  const slice = buildSlice(training, start, weekCount, { muscle: null, liftKey: null });
  const weeks: WeekMix[] = Array.from({ length: weekCount }, (_, week) => {
    const from = start + week * 7;
    return {
      bands: bandsBetween(slice, from, from + 6),
      sets: setsBetween(slice, from, from + 6),
    };
  });

  const options = new Map<string, ExerciseOption>();
  const sessions = new Map<string, Map<number, LiftSession>>();
  for (const workout of training) {
    const day = dayNumber(workout.day);
    for (const exercise of workout.exercises) {
      const sets = workingSets(exercise);
      if (sets === 0) {
        continue;
      }
      const option = options.get(exercise.key);
      if (option) {
        option.sets += sets;
        // The newest title wins, in case the athlete renamed it.
        option.name = exercise.name;
      } else {
        options.set(exercise.key, {
          key: exercise.key,
          name: exercise.name,
          sets,
          muscles: musclesOf(exercise),
        });
      }
      const session =
        exercise.load === "weighted" ? bestSession(day, exercise.sets) : null;
      if (session) {
        const lift = sessions.get(exercise.key) ?? new Map<number, LiftSession>();
        const known = lift.get(day);
        lift.set(day, known ? mergeSessions(known, session) : session);
        sessions.set(exercise.key, lift);
      }
    }
  }

  const exercises = [...options.values()].sort(
    (left, right) => right.sets - left.sets || left.name.localeCompare(right.name),
  );
  // Big lifts trained often come first, ahead of small ones done for many sets.
  const weight = (lift: Lift) =>
    lift.sessions.length * Math.max(...lift.sessions.map((session) => session.e1rmKg));
  const lifts = exercises
    .flatMap((option): Lift[] => {
      const found = sessions.get(option.key);
      if (!found || found.size < 2) {
        return [];
      }
      const ordered = [...found.values()].sort((left, right) => left.day - right.day);
      return [
        {
          ...option,
          sessions: ordered,
          plateaus: findPlateaus(option, ordered, lastDay),
        },
      ];
    })
    .sort((left, right) => weight(right) - weight(left));

  return {
    workouts: training,
    start,
    firstDay,
    lastDay,
    weekCount,
    blocks: findBlocks(days, start, weeks),
    exercises,
    lifts,
  };
}

export function sliceHistory(history: History, filter: Filter): Slice {
  return buildSlice(history.workouts, history.start, history.weekCount, filter);
}

function buildSlice(
  workouts: TrainingWorkout[],
  start: number,
  weekCount: number,
  filter: Filter,
): Slice {
  const days = weekCount * 7;
  const muscleTotals = new Float64Array((days + 1) * MUSCLE_COUNT);
  const bandTotals = new Float64Array((days + 1) * 3);
  const setTotals = new Float64Array(days + 1);
  for (const workout of workouts) {
    const row = dayNumber(workout.day) - start + 1;
    for (const exercise of workout.exercises) {
      if (!matches(exercise, filter)) {
        continue;
      }
      const sets = workingSets(exercise);
      setTotals[row]! += sets;
      if (exercise.primary) {
        muscleTotals[row * MUSCLE_COUNT + muscleIndex(exercise.primary)]! += sets;
      }
      for (const muscle of exercise.secondary) {
        muscleTotals[row * MUSCLE_COUNT + muscleIndex(muscle)]! +=
          sets * SECONDARY_SHARE;
      }
      for (const set of exercise.sets) {
        if (set.type !== "warmup" && set.reps && set.reps > 0) {
          bandTotals[row * 3 + bandIndex(set.reps)]! += 1;
        }
      }
    }
  }
  accumulate(muscleTotals, MUSCLE_COUNT);
  accumulate(bandTotals, 3);
  accumulate(setTotals, 1);
  return { start, days, muscleTotals, bandTotals, setTotals };
}

function accumulate(totals: Float64Array, width: number) {
  for (let index = width; index < totals.length; index += 1) {
    totals[index]! += totals[index - width]!;
  }
}

function between(
  totals: Float64Array,
  width: number,
  slice: Slice,
  from: number,
  to: number,
  column: number,
) {
  const low = Math.min(slice.days, Math.max(0, from - slice.start));
  const high = Math.min(slice.days, Math.max(low, to - slice.start + 1));
  return totals[high * width + column]! - totals[low * width + column]!;
}

/** Sets for one muscle from `from` to `to`, both included. */
export function muscleSets(
  slice: Slice,
  muscle: number,
  from: number,
  to: number,
): number {
  return between(slice.muscleTotals, MUSCLE_COUNT, slice, from, to, muscle);
}

export function bandsBetween(slice: Slice, from: number, to: number): BandCounts {
  return [0, 1, 2].map((band) =>
    between(slice.bandTotals, 3, slice, from, to, band),
  ) as BandCounts;
}

export function setsBetween(slice: Slice, from: number, to: number): number {
  return between(slice.setTotals, 1, slice, from, to, 0);
}

export interface Reading {
  day: number;
  /** First day of the look-back window. */
  from: number;
  /** Weekly sets per muscle, in MUSCLES order. */
  muscles: number[];
  bands: BandCounts;
  identity: Identity;
  setsPerWeek: number;
}

/** What the four weeks up to `day` looked like, without reaching outside the range. */
export function readAt(
  slice: Slice,
  day: number,
  range: { from: number; to: number },
): Reading {
  const from = Math.max(range.from, day - WINDOW_DAYS + 1);
  // The first days of a range are read as a full week, or one workout looks like seven.
  const weeks = Math.max(7, day - from + 1) / 7;
  const bands = bandsBetween(slice, from, day);
  return {
    day,
    from,
    muscles: MUSCLES.map((_, index) => muscleSets(slice, index, from, day) / weeks),
    bands,
    identity: identityOf(bands),
    setsPerWeek: setsBetween(slice, from, day) / weeks,
  };
}

/** Weekly sets per muscle over a whole stretch: what is usual for this athlete. */
export function averageSets(slice: Slice, from: number, to: number): number[] {
  const weeks = Math.max(7, to - from + 1) / 7;
  return MUSCLES.map((_, index) => muscleSets(slice, index, from, to) / weeks);
}

/** Days since a muscle was last trained as of `day`, or null if not since `from`. */
export function daysSince(
  slice: Slice,
  muscle: number,
  day: number,
  from: number,
): number | null {
  for (let current = day; current >= from; current -= 1) {
    if (muscleSets(slice, muscle, current, current) > 0) {
      return day - current;
    }
  }
  return null;
}

export function matchesMuscle(muscles: Muscle[], muscle: Muscle | null): boolean {
  return muscle === null || muscles.includes(muscle);
}

function matches(exercise: TrainingExercise, filter: Filter): boolean {
  return (
    (filter.liftKey === null || exercise.key === filter.liftKey) &&
    (filter.muscle === null ||
      exercise.primary === filter.muscle ||
      exercise.secondary.includes(filter.muscle))
  );
}

function musclesOf(exercise: TrainingExercise): Muscle[] {
  return exercise.primary
    ? [exercise.primary, ...exercise.secondary]
    : exercise.secondary;
}

function workingSets(exercise: TrainingExercise): number {
  return exercise.sets.filter((set) => set.type !== "warmup").length;
}

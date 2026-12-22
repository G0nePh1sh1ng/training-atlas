import type { MetricSet } from "@/lib/analytics/metrics";

/** Fixed order everywhere: stacking, legends and colours never re-rank. */
export const GROUPS = ["push", "pull", "legs", "other"] as const;
export type Group = (typeof GROUPS)[number];

/**
 * weighted: the logged weight is the load.
 * bodyweight: the logged weight, if any, is added load.
 * assisted: the logged weight is help, so more is not better.
 * other: time or distance work.
 */
export type LoadKind = "weighted" | "bodyweight" | "assisted" | "other";

export interface TrainingExercise {
  key: string;
  name: string;
  group: Group;
  load: LoadKind;
  sets: MetricSet[];
}

export interface TrainingWorkout {
  id: string;
  title: string;
  /** Calendar day in the athlete's own time zone, YYYY-MM-DD. */
  day: string;
  /** Local start hour, 0-23. */
  hour: number;
  minutes: number | null;
  exercises: TrainingExercise[];
}

export type PrKind = "weight" | "e1rm" | "reps";

export interface PersonalRecord {
  id: string;
  day: string;
  workoutId: string;
  liftKey: string;
  liftName: string;
  kinds: PrKind[];
  weightKg: number | null;
  reps: number;
  e1rmKg: number | null;
  /** The set shown is also the heaviest load ever logged for this lift. */
  heaviest: boolean;
  previousWeightKg: number | null;
  previousE1rmKg: number | null;
  previousReps: number | null;
  /** Days since this lift last set a record or its first logged session. */
  daysWaited: number;
}

export interface LiftPoint {
  day: string;
  e1rmKg: number;
  weightKg: number;
  reps: number;
}

export interface LiftYear {
  key: string;
  name: string;
  group: Group;
  sessions: number;
  points: LiftPoint[];
  first: LiftPoint;
  best: LiftPoint;
  gainKg: number;
  gainPct: number;
}

export interface DayCell {
  day: string;
  sets: Record<Group, number>;
  totalSets: number;
  prCount: number;
  titles: string[];
}

export interface Gap {
  /** Last training day before the break. */
  from: string;
  /** First training day after it. */
  to: string;
  /** Full rest days in between. */
  days: number;
  workoutsAfter: number;
  prsAfter: number;
}

export interface GroupDrought {
  group: Group;
  from: string;
  to: string;
  days: number;
  otherWorkouts: number;
}

export interface WeekPattern {
  threshold: number;
  busyWeeks: number;
  quietWeeks: number;
  busyRate: number;
  quietRate: number;
  verdict: "busy" | "quiet" | "even";
}

export interface BlockComparison {
  weeks: number;
  then: { from: string; to: string; workoutsPerWeek: number; setsPerWeek: number };
  now: { from: string; to: string; workoutsPerWeek: number; setsPerWeek: number };
  lifts: Array<{ key: string; name: string; thenKg: number; nowKg: number }>;
}

export interface YearReview {
  year: number;
  workouts: TrainingWorkout[];
  days: DayCell[];
  /** Index into `days` of the last logged workout. */
  lastIndex: number;
  firstIndex: number;
  totals: {
    workouts: number;
    activeDays: number;
    sets: number;
    minutes: number;
    volumeKg: number;
  };
  groupSets: Record<Group, number>;
  monthly: Array<{ workouts: number; volumeKg: number }>;
  /** [weekday, Monday first][hour] workout counts. */
  rhythm: number[][];
  prs: PersonalRecord[];
  lifts: LiftYear[];
  signature: LiftYear | null;
  standout: LiftYear | null;
  standoutRecord: PersonalRecord | null;
  gap: Gap | null;
  drought: GroupDrought | null;
  pattern: WeekPattern | null;
  blocks: BlockComparison | null;
}

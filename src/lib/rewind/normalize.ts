import type { HevyWorkout, WorkoutEvent } from "@/lib/hevy/types";
import type { MetricSet } from "@/lib/analytics/metrics";
import { toLocalDay } from "./dates";
import type { Group, LoadKind, TrainingExercise, TrainingWorkout } from "./types";

export interface ExerciseTemplateInfo {
  id: string;
  type: string;
  muscle: string;
}

const MUSCLE_GROUPS: Record<string, Group> = {
  chest: "push",
  shoulders: "push",
  triceps: "push",
  lats: "pull",
  upper_back: "pull",
  lower_back: "pull",
  traps: "pull",
  biceps: "pull",
  forearms: "pull",
  quadriceps: "legs",
  hamstrings: "legs",
  glutes: "legs",
  calves: "legs",
  abductors: "legs",
  adductors: "legs",
};

export function groupForMuscle(muscle: string | undefined): Group {
  return (muscle && MUSCLE_GROUPS[muscle]) || "other";
}

/** Applies the event feed: newest version of each workout wins, deletes remove it. */
export function resolveEvents(events: WorkoutEvent[]): HevyWorkout[] {
  const latest = new Map<string, { at: number; workout: HevyWorkout | null }>();
  for (const event of events) {
    const id = event.type === "updated" ? event.workout.id : event.id;
    const stamp =
      event.type === "updated" ? event.workout.updated_at : event.deleted_at;
    // A delete without a timestamp is final: ids are not reused.
    const parsed = stamp ? Date.parse(stamp) : Number.POSITIVE_INFINITY;
    const at = Number.isFinite(parsed) || !stamp ? parsed : 0;
    const known = latest.get(id);
    if (!known || at > known.at) {
      latest.set(id, { at, workout: event.type === "updated" ? event.workout : null });
    }
  }
  return [...latest.values()].flatMap((entry) =>
    entry.workout ? [entry.workout] : [],
  );
}

export function normalizeWorkouts(
  workouts: HevyWorkout[],
  templates: ReadonlyMap<string, ExerciseTemplateInfo>,
  timeZone: string,
): TrainingWorkout[] {
  return workouts
    .flatMap((workout) => {
      const start = toLocalDay(workout.start_time, timeZone);
      if (!start) {
        return [];
      }
      const duration = workout.end_time
        ? (Date.parse(workout.end_time) - Date.parse(workout.start_time)) / 60_000
        : Number.NaN;
      return [
        {
          startedAt: Date.parse(workout.start_time),
          id: workout.id,
          title: workout.title,
          day: start.day,
          hour: start.hour,
          // A timer left running overnight would swamp the year's total.
          minutes: duration > 0 && duration <= 360 ? Math.round(duration) : null,
          exercises: (workout.exercises ?? []).map((exercise) =>
            normalizeExercise(exercise, templates),
          ),
        },
      ];
    })
    .sort((left, right) => left.startedAt - right.startedAt)
    .map(({ id, title, day, hour, minutes, exercises }) => ({
      id,
      title,
      day,
      hour,
      minutes,
      exercises,
    }));
}

function normalizeExercise(
  exercise: NonNullable<HevyWorkout["exercises"]>[number],
  templates: ReadonlyMap<string, ExerciseTemplateInfo>,
): TrainingExercise {
  const template = exercise.exercise_template_id
    ? templates.get(exercise.exercise_template_id)
    : undefined;
  const sets: MetricSet[] = (exercise.sets ?? []).map((set) => ({
    type: set.type,
    weightKg: finiteOrNull(set.weight_kg),
    reps: finiteOrNull(set.reps),
  }));
  return {
    key: exercise.exercise_template_id || exercise.title,
    name: exercise.title,
    group: groupForMuscle(template?.muscle),
    load: loadKind(template?.type, exercise.title, sets),
    sets,
  };
}

function loadKind(
  type: string | undefined,
  title: string,
  sets: MetricSet[],
): LoadKind {
  switch (type) {
    case "weight_reps":
      return "weighted";
    case "reps_only":
    case "bodyweight_reps":
      return "bodyweight";
    case "bodyweight_assisted_reps":
      return "assisted";
    case undefined:
      break;
    default:
      return "other";
  }
  if (/assisted/i.test(title)) {
    return "assisted";
  }
  if (sets.some((set) => (set.weightKg ?? 0) > 0 && (set.reps ?? 0) > 0)) {
    return "weighted";
  }
  return sets.some((set) => (set.reps ?? 0) > 0) ? "bodyweight" : "other";
}

function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

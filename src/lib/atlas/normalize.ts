import type { HevyWorkout } from "@/lib/hevy/types";
import { toLocalDay } from "./dates";
import { parseMuscle, type Muscle } from "./muscles";
import type { LoadKind, TrainingExercise, TrainingSet, TrainingWorkout } from "./types";

export interface ExerciseTemplateInfo {
  id: string;
  type: string;
  primary: string;
  secondary: string[];
}

/** Turns Hevy workouts into dated, muscle-tagged training, oldest first. */
export function normalizeWorkouts(
  workouts: HevyWorkout[],
  templates: ReadonlyMap<string, ExerciseTemplateInfo>,
  timeZone: string,
): TrainingWorkout[] {
  // A workout logged while pages load can shift the pages, so ids can repeat.
  const unique = new Map(workouts.map((workout) => [workout.id, workout]));
  return [...unique.values()]
    .flatMap((workout) => {
      const start = toLocalDay(workout.start_time, timeZone);
      return start
        ? [
            {
              at: Date.parse(workout.start_time),
              workout: {
                id: workout.id,
                title: workout.title,
                day: start.day,
                exercises: (workout.exercises ?? []).map((exercise) =>
                  normalizeExercise(exercise, templates),
                ),
              },
            },
          ]
        : [];
    })
    .sort((left, right) => left.at - right.at)
    .map(({ workout }) => workout);
}

function normalizeExercise(
  exercise: NonNullable<HevyWorkout["exercises"]>[number],
  templates: ReadonlyMap<string, ExerciseTemplateInfo>,
): TrainingExercise {
  const template = exercise.exercise_template_id
    ? templates.get(exercise.exercise_template_id)
    : undefined;
  const primary = parseMuscle(template?.primary);
  const secondary = (template?.secondary ?? [])
    .map(parseMuscle)
    .filter((muscle): muscle is Muscle => muscle !== null && muscle !== primary);
  const sets: TrainingSet[] = (exercise.sets ?? []).map((set) => ({
    type: set.type,
    weightKg: finiteOrNull(set.weight_kg),
    reps: finiteOrNull(set.reps),
  }));
  return {
    key: exercise.exercise_template_id || exercise.title,
    name: exercise.title,
    primary,
    secondary: [...new Set(secondary)],
    load: loadKind(template?.type, exercise.title, sets),
    sets,
  };
}

function loadKind(
  type: string | undefined,
  title: string,
  sets: TrainingSet[],
): LoadKind {
  if (type !== undefined) {
    return type === "weight_reps" ? "weighted" : "other";
  }
  const loaded = sets.some((set) => (set.weightKg ?? 0) > 0 && (set.reps ?? 0) > 0);
  return loaded && !/assisted/i.test(title) ? "weighted" : "other";
}

function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

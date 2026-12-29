import type { Muscle } from "./muscles";

export interface TrainingSet {
  type: "normal" | "warmup" | "failure" | "dropset";
  weightKg: number | null;
  reps: number | null;
}

/**
 * weighted: the logged weight is the load, so an estimated max makes sense.
 * other: bodyweight, assisted, time or distance work.
 */
export type LoadKind = "weighted" | "other";

export interface TrainingExercise {
  key: string;
  name: string;
  primary: Muscle | null;
  secondary: Muscle[];
  load: LoadKind;
  sets: TrainingSet[];
}

export interface TrainingWorkout {
  id: string;
  title: string;
  /** Calendar day in the athlete's own time zone, YYYY-MM-DD. */
  day: string;
  exercises: TrainingExercise[];
}

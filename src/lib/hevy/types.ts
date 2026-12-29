export type HevySetType = "normal" | "warmup" | "failure" | "dropset";

export interface HevyWorkoutSet {
  type: HevySetType;
  weight_kg: number | null;
  reps: number | null;
}

export interface HevyWorkoutExercise {
  title: string;
  exercise_template_id?: string;
  sets: HevyWorkoutSet[];
}

export interface HevyWorkout {
  id: string;
  title: string;
  start_time: string;
  exercises?: HevyWorkoutExercise[];
}

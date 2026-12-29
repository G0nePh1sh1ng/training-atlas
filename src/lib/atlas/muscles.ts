/** Hevy's muscle groups that have a place on the body, in head-to-toe order. */
export const MUSCLES = [
  "shoulders",
  "chest",
  "triceps",
  "biceps",
  "forearms",
  "traps",
  "upper_back",
  "lats",
  "lower_back",
  "abdominals",
  "glutes",
  "quadriceps",
  "hamstrings",
  "adductors",
  "abductors",
  "calves",
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const MUSCLE_COUNT = MUSCLES.length;

export const MUSCLE_LABELS: Record<Muscle, string> = {
  shoulders: "Shoulders",
  chest: "Chest",
  triceps: "Triceps",
  biceps: "Biceps",
  forearms: "Forearms",
  traps: "Traps",
  upper_back: "Upper back",
  lats: "Lats",
  lower_back: "Lower back",
  abdominals: "Abs",
  glutes: "Glutes",
  quadriceps: "Quads",
  hamstrings: "Hamstrings",
  adductors: "Adductors",
  abductors: "Abductors",
  calves: "Calves",
};

const INDEX = new Map<string, number>(MUSCLES.map((muscle, index) => [muscle, index]));

/** Neck, cardio, full body, other and unknown groups have no row, so they return null. */
export function parseMuscle(value: string | undefined): Muscle | null {
  return value !== undefined && INDEX.has(value) ? (value as Muscle) : null;
}

export function muscleIndex(muscle: Muscle): number {
  return INDEX.get(muscle)!;
}

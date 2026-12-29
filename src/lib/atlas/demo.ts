import { dayFromNumber, dayNumber, weekdayIndex } from "./dates";
import type { Muscle } from "./muscles";
import type { TrainingSet, TrainingWorkout } from "./types";

export const SAMPLES = ["full", "new", "empty"] as const;
export type Sample = (typeof SAMPLES)[number];

export const SAMPLE_LABELS: Record<Sample, string> = {
  full: "Full history",
  new: "First month",
  empty: "Empty log",
};

export function parseSample(value: string | undefined): Sample {
  return SAMPLES.find((sample) => sample === value) ?? "full";
}

interface DemoLift {
  name: string;
  primary: Muscle;
  secondary: Muscle[];
  /** main lifts follow the phase's rep target, accessories its lighter one. */
  role: "main" | "accessory";
  step: number;
  /** Estimated max in kg at dates in order; straight lines in between. */
  curve: Array<[string, number]>;
  /** Fixed reps, for lifts whose rep range never follows the plan. */
  reps?: number;
}

const LIFTS = {
  bench: main("Bench Press (Barbell)", "chest", ["triceps", "shoulders"], 2.5, [
    ["2024-06-03", 86],
    ["2024-10-13", 97],
    ["2024-12-22", 102],
    ["2025-01-09", 95],
    ["2025-04-20", 107],
    ["2025-08-20", 106],
    ["2025-11-30", 116],
    ["2026-03-15", 118],
    ["2026-05-11", 98],
    ["2026-08-23", 113],
    ["2026-09-11", 110],
    ["2026-12-27", 124],
  ]),
  squat: main("Squat (Barbell)", "quadriceps", ["glutes", "lower_back"], 2.5, [
    ["2024-06-03", 108],
    ["2024-12-22", 134],
    ["2025-01-09", 124],
    ["2025-08-31", 146],
    ["2025-11-30", 160],
    ["2026-05-10", 172],
    ["2026-08-23", 158],
    ["2026-09-11", 152],
    ["2026-10-12", 172],
    ["2026-12-27", 168],
  ]),
  deadlift: main(
    "Deadlift (Barbell)",
    "glutes",
    ["hamstrings", "lower_back", "traps"],
    2.5,
    [
      ["2024-06-03", 132],
      ["2024-12-22", 162],
      ["2025-01-09", 150],
      ["2025-06-15", 172],
      ["2025-11-30", 188],
      ["2026-05-10", 203],
      ["2026-08-23", 190],
      ["2026-09-11", 184],
      ["2026-12-27", 212],
    ],
  ),
  press: main("Overhead Press (Barbell)", "shoulders", ["triceps"], 1.25, [
    ["2024-06-03", 52],
    ["2024-12-22", 61],
    ["2025-01-09", 57],
    ["2025-04-10", 63],
    ["2025-11-10", 63],
    ["2026-03-15", 68],
    ["2026-05-11", 55],
    ["2026-12-27", 71],
  ]),
  row: main("Bent Over Row (Barbell)", "upper_back", ["lats", "biceps"], 2.5, [
    ["2024-06-03", 78],
    ["2025-03-01", 92],
    ["2025-12-01", 103],
    ["2026-05-10", 112],
    ["2026-12-27", 117],
  ]),
  incline: accessory(
    "Incline Bench Press (Dumbbell)",
    "chest",
    ["shoulders", "triceps"],
    2,
    34,
    46,
  ),
  fly: accessory("Cable Fly Crossovers", "chest", [], 2.5, 22, 31),
  lateral: accessory("Lateral Raise (Dumbbell)", "shoulders", [], 1, 12, 18, 15),
  pushdown: accessory("Triceps Pushdown", "triceps", [], 2.5, 34, 49),
  pulldown: accessory(
    "Lat Pulldown (Cable)",
    "lats",
    ["biceps", "upper_back"],
    2.5,
    72,
    96,
  ),
  facePull: accessory("Face Pull", "upper_back", ["shoulders"], 2.5, 28, 41, 15),
  curl: accessory("Bicep Curl (Dumbbell)", "biceps", ["forearms"], 1, 17, 24),
  shrug: accessory("Shrug (Dumbbell)", "traps", ["forearms"], 2, 42, 60),
  legPress: accessory("Leg Press", "quadriceps", ["glutes"], 5, 190, 268),
  romanian: accessory(
    "Romanian Deadlift (Barbell)",
    "hamstrings",
    ["glutes", "lower_back"],
    2.5,
    98,
    142,
  ),
  legCurl: accessory("Lying Leg Curl (Machine)", "hamstrings", [], 2.5, 44, 61),
  lunge: accessory(
    "Walking Lunge (Dumbbell)",
    "quadriceps",
    ["glutes", "adductors"],
    2,
    28,
    44,
    14,
  ),
  adductor: accessory("Hip Adduction (Machine)", "adductors", [], 5, 60, 88),
  abductor: accessory("Hip Abduction (Machine)", "abductors", ["glutes"], 5, 58, 84),
  calf: accessory("Standing Calf Raise (Machine)", "calves", [], 5, 90, 131, 15),
  crunch: accessory("Cable Crunch", "abdominals", [], 2.5, 45, 66, 15),
};
type LiftName = keyof typeof LIFTS;

const FULL_WEEK: LiftName[][] = [
  ["bench", "row", "press", "pulldown", "lateral", "pushdown"],
  ["squat", "romanian", "legPress", "calf", "crunch"],
  ["incline", "press", "pulldown", "fly", "facePull", "curl"],
  ["deadlift", "lunge", "legCurl", "adductor", "abductor"],
];

interface Phase {
  title: string;
  from: string;
  to: string;
  main: number[];
  accessory: number[];
  sets: number;
  week: LiftName[][];
}

const PHASES: Phase[] = [
  phase("Base", "2024-06-03", "2024-10-13", [8, 9, 10], [10, 12], 3, FULL_WEEK),
  phase("Strength", "2024-10-14", "2024-12-22", [3, 4, 5], [5, 6], 3, [
    ["bench", "row", "press", "pushdown"],
    ["squat", "romanian", "legPress", "crunch"],
    ["press", "bench", "pulldown", "curl"],
    ["deadlift", "squat", "legCurl"],
  ]),
  phase("Restart", "2025-01-09", "2025-04-06", [11, 12], [15, 16], 3, FULL_WEEK),
  phase("Volume", "2025-04-07", "2025-08-31", [7, 8, 9], [10, 12], 4, FULL_WEEK),
  phase("Strength", "2025-09-01", "2025-11-30", [3, 4, 5], [5, 7], 4, [
    ["bench", "row", "press", "shrug"],
    ["squat", "romanian", "legPress", "calf"],
    ["press", "bench", "pulldown", "pushdown"],
    ["deadlift", "squat", "legCurl", "crunch"],
  ]),
  phase("Build", "2025-12-01", "2026-03-15", [6, 7, 8], [10, 12], 3, FULL_WEEK),
  // A sore shoulder: no pressing for eight weeks.
  phase("No pressing", "2026-03-16", "2026-05-10", [5, 6, 8], [10, 12], 4, [
    ["row", "pulldown", "curl", "shrug"],
    ["squat", "romanian", "legPress", "calf"],
    ["row", "facePull", "pulldown", "crunch"],
    ["deadlift", "lunge", "legCurl", "adductor"],
  ]),
  // Race training: legs drop to one light day.
  phase("Upper focus", "2026-05-11", "2026-08-23", [8, 9, 10], [13, 15], 4, [
    ["bench", "row", "lateral", "pushdown"],
    ["incline", "pulldown", "facePull", "curl"],
    ["press", "fly", "row", "crunch"],
    ["squat", "legCurl"],
  ]),
  phase("Peak", "2026-09-11", "2026-12-27", [2, 3, 4, 5], [5, 6, 8], 4, [
    ["bench", "row", "press", "pushdown"],
    ["squat", "romanian", "crunch"],
    ["bench", "press", "pulldown", "curl"],
    ["deadlift", "squat", "legCurl"],
  ]),
];

function main(
  name: string,
  primary: Muscle,
  secondary: Muscle[],
  step: number,
  curve: DemoLift["curve"],
): DemoLift {
  return { name, primary, secondary, role: "main", step, curve };
}

function accessory(
  name: string,
  primary: Muscle,
  secondary: Muscle[],
  step: number,
  from: number,
  to: number,
  reps?: number,
): DemoLift {
  return {
    name,
    primary,
    secondary,
    role: "accessory",
    step,
    reps,
    curve: [
      ["2024-06-03", from],
      ["2025-05-01", from + (to - from) * 0.55],
      ["2025-09-15", from + (to - from) * 0.56],
      ["2026-12-27", to],
    ],
  };
}

function phase(
  title: string,
  from: string,
  to: string,
  mainReps: number[],
  accessoryReps: number[],
  sets: number,
  week: LiftName[][],
): Phase {
  return { title, from, to, main: mainReps, accessory: accessoryReps, sets, week };
}

/** A fictional athlete. Seeded, so every visit and every test sees the same history. */
export function createDemoHistory(sample: Sample = "full"): TrainingWorkout[] {
  if (sample === "empty") {
    return [];
  }
  const history = PHASES.reduce<{ workouts: TrainingWorkout[]; random: () => number }>(
    (state, current) => {
      state.workouts.push(...generatePhase(current, state.random));
      return state;
    },
    { workouts: [], random: seededRandom(2_026) },
  ).workouts;
  if (sample === "full") {
    return history;
  }
  // The same athlete's first weeks, moved to the end of the log.
  const shift = dayNumber("2026-11-30") - dayNumber(history[0]!.day);
  return history.slice(0, 13).map((workout) => ({
    ...workout,
    id: `new-${workout.id}`,
    day: dayFromNumber(dayNumber(workout.day) + shift),
  }));
}

function generatePhase(current: Phase, random: () => number): TrainingWorkout[] {
  const workouts: TrainingWorkout[] = [];
  let turn = 0;
  for (let day = dayNumber(current.from); day <= dayNumber(current.to); day += 1) {
    const date = dayFromNumber(day);
    // Mon, Tue, Thu, Sat.
    const chance = [0.95, 0.94, 0.06, 0.93, 0.06, 0.88, 0.02][weekdayIndex(date)]!;
    if (random() > chance) {
      continue;
    }
    const names = current.week[turn % current.week.length]!;
    turn += 1;
    const cutShort = random() < 0.1;
    workouts.push({
      id: `demo-${date}`,
      title: `${current.title} ${((turn - 1) % current.week.length) + 1}`,
      day: date,
      exercises: names.slice(0, cutShort ? 3 : names.length).map((key) => {
        const lift = LIFTS[key];
        return {
          key: lift.name,
          name: lift.name,
          primary: lift.primary,
          secondary: lift.secondary,
          load: "weighted",
          sets: createSets(lift, current, day, random),
        };
      }),
    });
  }
  return workouts;
}

function createSets(
  lift: DemoLift,
  current: Phase,
  day: number,
  random: () => number,
): TrainingSet[] {
  const options = lift.role === "main" ? current.main : current.accessory;
  const target = lift.reps ?? options[Math.floor(random() * options.length)]!;
  const max = valueAt(lift.curve, day) * (0.972 + random() * 0.028);
  const weightKg = Math.max(
    lift.step,
    Math.round(max / (1 + target / 30) / lift.step) * lift.step,
  );
  // Weights come in steps, so the reps absorb the difference, as they do in a gym.
  const possible = Math.round((max / weightKg - 1) * 30);
  const reps = Math.min(target + 2, Math.max(target - 2, possible, 1));
  const count = lift.role === "main" ? current.sets : Math.min(3, current.sets);
  const working = Array.from({ length: count }, (_, index): TrainingSet => ({
    type: "normal",
    weightKg,
    reps: Math.max(1, reps - (index > 1 && random() > 0.6 ? 1 : 0)),
  }));
  if (lift.role === "accessory") {
    return working;
  }
  const warmup = Math.round((weightKg * 0.55) / lift.step) * lift.step;
  return [{ type: "warmup", weightKg: warmup, reps: 8 }, ...working];
}

function valueAt(curve: DemoLift["curve"], day: number): number {
  for (let index = 1; index < curve.length; index += 1) {
    const [toDate, to] = curve[index]!;
    if (day <= dayNumber(toDate)) {
      const [fromDate, from] = curve[index - 1]!;
      const start = dayNumber(fromDate);
      return from + ((to - from) * (day - start)) / (dayNumber(toDate) - start);
    }
  }
  return curve.at(-1)![1];
}

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

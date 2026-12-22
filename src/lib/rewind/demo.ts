import type { MetricSet } from "@/lib/analytics/metrics";
import { dayFromNumber, dayNumber, weekdayIndex } from "./dates";
import type { Group, LoadKind, TrainingWorkout } from "./types";

export const SAMPLES = ["year", "new", "empty"] as const;
export type Sample = (typeof SAMPLES)[number];

export const SAMPLE_LABELS: Record<Sample, string> = {
  year: "Full year",
  new: "First month",
  empty: "Brand new account",
};

export function parseSample(value: string | undefined): Sample {
  return SAMPLES.find((sample) => sample === value) ?? "year";
}

interface DemoLift {
  name: string;
  group: Group;
  load?: LoadKind;
  /** Estimated 1RM in kg on the first and last day; unused for bodyweight lifts. */
  from: number;
  to: number;
  step: number;
  sets: number;
  reps: number[];
}

const LIFTS = {
  bench: lift("Bench Press (Barbell)", "push", 82, 106, 2.5, 4, [8, 6, 5]),
  press: lift("Overhead Press (Barbell)", "push", 50, 63, 1.25, 3, [8, 6, 5]),
  incline: lift("Incline Bench Press (Dumbbell)", "push", 34, 45, 2, 3, [10, 9, 8]),
  pushdown: lift("Triceps Pushdown", "push", 34, 46, 2.5, 3, [12, 12, 10]),
  row: lift("Bent Over Row (Barbell)", "pull", 78, 99, 2.5, 4, [8, 8, 6]),
  pulldown: lift("Lat Pulldown (Cable)", "pull", 72, 91, 2.5, 3, [10, 10, 8]),
  curl: lift("Bicep Curl (Dumbbell)", "pull", 18, 24, 1, 3, [12, 10, 8]),
  pullup: { ...lift("Pull Up", "pull", 0, 0, 1, 3, [6]), load: "bodyweight" as const },
  squat: lift("Squat (Barbell)", "legs", 112, 154, 2.5, 4, [8, 6, 5]),
  deadlift: lift("Deadlift (Barbell)", "legs", 138, 187, 2.5, 3, [6, 5, 3]),
  legPress: lift("Leg Press", "legs", 180, 212, 5, 3, [12, 10, 10]),
  legCurl: lift("Lying Leg Curl (Machine)", "legs", 44, 58, 2.5, 3, [12, 10, 10]),
};

const SESSIONS = {
  push: {
    title: "Push",
    lifts: [LIFTS.bench, LIFTS.press, LIFTS.incline, LIFTS.pushdown],
  },
  pull: { title: "Pull", lifts: [LIFTS.row, LIFTS.pullup, LIFTS.pulldown, LIFTS.curl] },
  legs: {
    title: "Legs",
    lifts: [LIFTS.squat, LIFTS.deadlift, LIFTS.legPress, LIFTS.legCurl],
  },
  upper: {
    title: "Upper body",
    lifts: [LIFTS.bench, LIFTS.pulldown, LIFTS.press, LIFTS.curl],
  },
};
type SessionName = keyof typeof SESSIONS;

function lift(
  name: string,
  group: Group,
  from: number,
  to: number,
  step: number,
  sets: number,
  reps: number[],
): DemoLift {
  return { name, group, from, to, step, sets, reps };
}

const START = "2025-09-01";
const END = "2026-12-19";
const BREAKS: Array<[string, string]> = [
  ["2025-12-22", "2026-01-04"],
  ["2026-04-11", "2026-05-01"],
];
const NO_LEGS: [string, string] = ["2026-07-06", "2026-08-16"];

/** A fictional athlete. Seeded, so every visit and every test sees the same year. */
export function createDemoHistory(sample: Sample = "year"): TrainingWorkout[] {
  if (sample === "empty") {
    return [];
  }
  const history = generate();
  if (sample === "year") {
    return history;
  }
  // The first weeks of the same athlete, moved to the end of the year.
  const shift = dayNumber("2026-11-24") - dayNumber(history[0]!.day);
  return history.slice(0, 9).map((workout) => ({
    ...workout,
    id: `new-${workout.id}`,
    day: dayFromNumber(dayNumber(workout.day) + shift),
  }));
}

function generate(): TrainingWorkout[] {
  const random = seededRandom(20_26);
  const start = dayNumber(START);
  const end = dayNumber(END);
  const workouts: TrainingWorkout[] = [];
  const rotation: SessionName[] = ["push", "pull", "legs", "upper"];
  let turn = 0;

  for (let current = start; current <= end; current += 1) {
    const day = dayFromNumber(current);
    if (BREAKS.some(([from, to]) => day >= from && day <= to)) {
      continue;
    }
    const weekday = weekdayIndex(day);
    // Mon, Tue, Thu, Sat, with busier and quieter weeks.
    const chance = [0.9, 0.93, 0.12, 0.84, 0.15, 0.66, 0.05][weekday]!;
    const week = Math.floor((current + 3) / 7);
    const mood = 0.72 + 0.34 * Math.abs(Math.sin(week * 1.7));
    if (random() > chance * mood) {
      continue;
    }

    let name = rotation[turn % rotation.length]!;
    turn += 1;
    if (name === "legs" && day >= NO_LEGS[0] && day <= NO_LEGS[1]) {
      name = "upper";
    }
    const session = SESSIONS[name];
    const progress = (current - start) / (end - start);
    const hour =
      weekday >= 5 ? 9 + Math.floor(random() * 3) : 17 + Math.floor(random() * 3);
    workouts.push({
      id: `demo-${day}`,
      title: session.title,
      day,
      hour,
      minutes: 52 + Math.floor(random() * 31),
      exercises: chooseLifts(session.lifts, random).map((item) => ({
        key: item.name,
        name: item.name,
        group: item.group,
        load: item.load ?? "weighted",
        sets: createSets(item, strengthAt(progress, day), random),
      })),
    });
  }
  return workouts;
}

/** Some days get cut short, and some finish with extra sets. */
function chooseLifts(lifts: DemoLift[], random: () => number): DemoLift[] {
  const roll = random();
  if (roll < 0.14) {
    return lifts.slice(0, 2);
  }
  if (roll < 0.36) {
    return lifts.slice(0, 3);
  }
  return roll > 0.8
    ? lifts.map((item, index) => (index > 1 ? { ...item, sets: item.sets + 2 } : item))
    : lifts;
}

/** Share of the year's gain reached so far: quick start, a dip after each break. */
function strengthAt(progress: number, day: string): number {
  const curve = 0.72 * progress ** 0.8 + 0.28 * progress ** 3;
  const dip = BREAKS.reduce((loss, [, to]) => {
    const since = dayNumber(day) - dayNumber(to);
    return since > 0 && since < 28 ? loss + 0.16 * (1 - since / 28) : loss;
  }, 0);
  return curve - dip;
}

function createSets(
  item: DemoLift,
  strength: number,
  random: () => number,
): MetricSet[] {
  if (item.load === "bodyweight") {
    const reps = Math.round(5 + strength * 8 + random() * 1.4);
    return Array.from({ length: item.sets }, (_, index) => ({
      type: "normal",
      weightKg: null,
      reps: Math.max(3, reps - index),
    }));
  }
  const max =
    (item.from + (item.to - item.from) * strength) * (0.955 + random() * 0.05);
  const reps = item.reps[Math.floor(random() * item.reps.length)]!;
  const weight = Math.floor(max / (1 + reps / 30) / item.step) * item.step;
  const warmup = Math.round((weight * 0.55) / item.step) * item.step;
  return [
    { type: "warmup", weightKg: warmup, reps: 8 },
    ...Array.from({ length: item.sets }, (_, index): MetricSet => ({
      type: "normal",
      weightKg: weight,
      reps: Math.max(2, reps - (index > 1 && random() > 0.5 ? 1 : 0)),
    })),
  ];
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

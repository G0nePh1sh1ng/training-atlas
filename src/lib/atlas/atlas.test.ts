import { describe, expect, it } from "vitest";
import { buildHistory, daysSince, readAt, sliceHistory, type Filter } from "./atlas";
import { dayFromNumber, dayNumber } from "./dates";
import { createDemoHistory } from "./demo";
import { MUSCLES, muscleIndex, type Muscle } from "./muscles";
import type { TrainingExercise, TrainingSet, TrainingWorkout } from "./types";

const ALL: Filter = { muscle: null, liftKey: null };
const START = dayNumber("2026-01-05");

function sets(count: number, reps: number, weightKg = 100): TrainingSet[] {
  return Array.from({ length: count }, () => ({ type: "normal", weightKg, reps }));
}

function exercise(patch: Partial<TrainingExercise> = {}): TrainingExercise {
  return {
    key: "bench",
    name: "Bench",
    primary: "chest",
    secondary: ["triceps"],
    load: "weighted",
    sets: sets(4, 5),
    ...patch,
  };
}

function workout(offset: number, exercises: TrainingExercise[]): TrainingWorkout {
  const day = dayFromNumber(START + offset);
  return { id: `${day}-${exercises.length}`, title: "Session", day, exercises };
}

const at = (muscle: Muscle) => muscleIndex(muscle);

describe("reading a moment", () => {
  const history = buildHistory([
    workout(0, [
      exercise({ sets: [...sets(4, 5), { type: "warmup", weightKg: 40, reps: 8 }] }),
    ]),
    workout(27, [exercise({ sets: sets(8, 10) })]),
    workout(28, [
      exercise({ key: "squat", name: "Squat", primary: "quadriceps", secondary: [] }),
    ]),
  ])!;
  const range = { from: history.firstDay, to: history.lastDay };

  it("averages working sets over four weeks and gives assisting muscles half", () => {
    const reading = readAt(sliceHistory(history, ALL), START + 27, range);
    expect(reading.muscles[at("chest")]).toBe(3);
    expect(reading.muscles[at("triceps")]).toBe(1.5);
    expect(reading.bands).toEqual([4, 8, 0]);
    expect(reading.identity).toBe("hypertrophy");
  });

  it("drops a workout on the day it leaves the window", () => {
    const reading = readAt(sliceHistory(history, ALL), START + 28, range);
    expect(reading.bands).toEqual([4, 8, 0]);
    expect(reading.muscles[at("chest")]).toBe(2);
  });

  it("does not inflate the first day into a full week of training", () => {
    const reading = readAt(sliceHistory(history, ALL), START, range);
    expect(reading.muscles[at("chest")]).toBe(4);
  });

  it("applies the same filter to every number", () => {
    const quads = sliceHistory(history, { muscle: "quadriceps", liftKey: null });
    const reading = readAt(quads, START + 28, range);
    expect(reading.muscles[at("chest")]).toBe(0);
    expect(reading.bands).toEqual([4, 0, 0]);
    expect(reading.setsPerWeek).toBe(1);
  });

  it("knows how long a muscle has been left alone", () => {
    const slice = sliceHistory(history, ALL);
    expect(daysSince(slice, at("chest"), START + 28, START)).toBe(1);
    expect(daysSince(slice, at("calves"), START + 28, START)).toBeNull();
  });
});

describe("sample athlete", () => {
  const history = buildHistory(createDemoHistory())!;

  it("shows the eight weeks without pressing as an empty chest", () => {
    const slice = sliceHistory(history, ALL);
    const range = { from: history.firstDay, to: history.lastDay };
    expect(readAt(slice, dayNumber("2026-05-09"), range).muscles[at("chest")]).toBe(0);
    expect(
      readAt(slice, dayNumber("2026-03-01"), range).muscles[at("chest")],
    ).toBeGreaterThan(5);
  });

  it("splits into blocks close to how the training was planned", () => {
    const blocks = history.blocks;
    expect(blocks.filter((block) => block.kind === "break")).toHaveLength(2);
    const identities = blocks.map((block) => block.identity);
    expect(identities).toContain("strength");
    expect(identities).toContain("hypertrophy");
    expect(blocks.length).toBeLessThanOrEqual(13);
    for (let index = 1; index < blocks.length; index += 1) {
      expect(blocks[index]!.from).toBe(blocks[index - 1]!.to + 1);
    }
  });

  it("finds the bench plateau, and the squat one that is still open", () => {
    const lift = (name: string) =>
      history.lifts.find((item) => item.name.startsWith(name))!;
    expect(
      lift("Bench Press").plateaus.some((plateau) => plateau.outcome === "broken"),
    ).toBe(true);
    expect(lift("Squat").plateaus.at(-1)?.outcome).toBe("open");
  });

  it("copes with a new account and an empty one", () => {
    expect(buildHistory([])).toBeNull();
    const fresh = buildHistory(createDemoHistory("new"))!;
    expect(fresh.blocks).toHaveLength(1);
    expect(fresh.lifts.every((lift) => lift.plateaus.length === 0)).toBe(true);
    expect(
      readAt(sliceHistory(fresh, ALL), fresh.lastDay, {
        from: fresh.firstDay,
        to: fresh.lastDay,
      }).muscles,
    ).toHaveLength(MUSCLES.length);
  });
});

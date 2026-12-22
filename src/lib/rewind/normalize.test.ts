import { describe, expect, it } from "vitest";
import type { HevyWorkout } from "@/lib/hevy/types";
import { angleDelta } from "./disc";
import { formatWeight } from "./format";
import { normalizeWorkouts, resolveEvents } from "./normalize";

function hevyWorkout(patch: Partial<HevyWorkout> = {}): HevyWorkout {
  return {
    id: "w1",
    title: "Push",
    start_time: "2026-01-01T03:30:00Z",
    end_time: "2026-01-01T04:30:00Z",
    updated_at: "2026-01-01T04:30:00Z",
    exercises: [
      {
        title: "Bench Press (Barbell)",
        exercise_template_id: "T1",
        sets: [{ type: "normal", weight_kg: 100, reps: 5 }],
      },
    ],
    ...patch,
  };
}
const templates = new Map([["T1", { id: "T1", type: "weight_reps", muscle: "chest" }]]);

describe("normalizeWorkouts", () => {
  it("files a late session under the athlete's own day and year", () => {
    const [local] = normalizeWorkouts([hevyWorkout()], templates, "America/New_York");
    expect(local).toMatchObject({ day: "2025-12-31", hour: 22, minutes: 60 });
    const [utc] = normalizeWorkouts([hevyWorkout()], templates, "UTC");
    expect(utc).toMatchObject({ day: "2026-01-01", hour: 3 });
  });

  it("reads muscle and load from the exercise template", () => {
    const [result] = normalizeWorkouts([hevyWorkout()], templates, "UTC");
    expect(result?.exercises[0]).toMatchObject({ group: "push", load: "weighted" });
  });

  it("copes with a missing template, no exercises, bad dates and a runaway timer", () => {
    const results = normalizeWorkouts(
      [
        hevyWorkout({
          exercises: [
            {
              title: "Assisted Pull Up",
              sets: [{ type: "normal", weight_kg: 20, reps: 8 }],
            },
          ],
          end_time: "2026-01-02T03:30:00Z",
        }),
        hevyWorkout({ id: "w2", exercises: undefined }),
        hevyWorkout({ id: "w3", start_time: "not a date" }),
      ],
      new Map(),
      "UTC",
    );
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({ minutes: null });
    expect(results[0]?.exercises[0]).toMatchObject({
      load: "assisted",
      group: "other",
    });
  });
});

describe("resolveEvents", () => {
  it("keeps the newest version of a workout and drops deleted ones", () => {
    const edited = hevyWorkout({ title: "Edited", updated_at: "2026-02-01T00:00:00Z" });
    const result = resolveEvents([
      { type: "updated", workout: hevyWorkout() },
      { type: "updated", workout: edited },
      { type: "updated", workout: hevyWorkout({ id: "gone" }) },
      { type: "deleted", id: "gone", deleted_at: "2026-03-01T00:00:00Z" },
      { type: "updated", workout: hevyWorkout({ id: "gone-too" }) },
      { type: "deleted", id: "gone-too" },
    ]);
    expect(result).toEqual([edited]);
  });
});

describe("display helpers", () => {
  it("shows pounds as they were loaded", () => {
    expect(formatWeight(102.0583, "lb")).toBe("225 lb");
    expect(formatWeight(82.5, "kg")).toBe("82.5 kg");
  });

  it("turns the short way across the top of the plate", () => {
    expect(angleDelta(3.1, -3.1)).toBeCloseTo(0.083, 2);
  });
});

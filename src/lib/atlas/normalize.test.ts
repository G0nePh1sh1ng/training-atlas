import { describe, expect, it } from "vitest";
import type { HevyWorkout } from "@/lib/hevy/types";
import { formatWeight } from "./format";
import { normalizeWorkouts } from "./normalize";

function hevyWorkout(patch: Partial<HevyWorkout> = {}): HevyWorkout {
  return {
    id: "w1",
    title: "Push",
    start_time: "2026-01-01T03:30:00Z",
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
const templates = new Map([
  [
    "T1",
    {
      id: "T1",
      type: "weight_reps",
      primary: "chest",
      secondary: ["triceps", "chest", "neck", "triceps"],
    },
  ],
]);

describe("normalizeWorkouts", () => {
  it("files a late session under the athlete's own day", () => {
    const day = (zone: string) =>
      normalizeWorkouts([hevyWorkout()], templates, zone)[0]?.day;
    expect(day("America/New_York")).toBe("2025-12-31");
    expect(day("UTC")).toBe("2026-01-01");
  });

  it("reads muscles and load from the exercise template", () => {
    const [result] = normalizeWorkouts([hevyWorkout()], templates, "UTC");
    expect(result?.exercises[0]).toMatchObject({
      primary: "chest",
      secondary: ["triceps"],
      load: "weighted",
    });
  });

  it("copes with repeats, missing templates, no exercises and bad dates", () => {
    const results = normalizeWorkouts(
      [
        hevyWorkout({
          exercises: [
            {
              title: "Assisted Pull Up",
              sets: [{ type: "normal", weight_kg: 20, reps: 8 }],
            },
          ],
        }),
        hevyWorkout({ id: "w2", exercises: undefined }),
        hevyWorkout({ id: "w2", exercises: undefined }),
        hevyWorkout({ id: "w3", start_time: "not a date" }),
      ],
      new Map(),
      "UTC",
    );
    expect(results).toHaveLength(2);
    expect(results[0]?.exercises[0]).toMatchObject({ primary: null, load: "other" });
  });
});

it("shows pounds as they were loaded", () => {
  expect(formatWeight(102.0583, "lb")).toBe("225 lb");
});

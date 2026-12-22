import { describe, expect, it } from "vitest";
import {
  availableYears,
  buildYearReview,
  findPersonalRecords,
  standingOn,
  workoutVolumeKg,
} from "./analyze";
import { createDemoHistory } from "./demo";
import { scenesFor } from "./story";
import type { LoadKind, TrainingWorkout } from "./types";

type SetInput = [weight: number | null, reps: number, type?: "warmup" | "normal"];

function workout(
  day: string,
  sets: SetInput[],
  { lift = "Bench", load = "weighted" as LoadKind, group = "push" as const } = {},
): TrainingWorkout {
  return {
    id: `${day}-${lift}`,
    title: lift,
    day,
    hour: 18,
    minutes: 60,
    exercises: [
      {
        key: lift,
        name: lift,
        group,
        load,
        sets: sets.map(([weightKg, reps, type = "normal"]) => ({
          weightKg,
          reps,
          type,
        })),
      },
    ],
  };
}

describe("findPersonalRecords", () => {
  it("treats the first session as a baseline, not a record", () => {
    expect(findPersonalRecords([workout("2026-01-01", [[100, 5]])])).toEqual([]);
  });

  it("records a heavier load and how long the old best stood", () => {
    const [pr] = findPersonalRecords([
      workout("2026-01-01", [[100, 5]]),
      workout("2026-01-05", [[95, 5]]),
      workout("2026-01-11", [[105, 5]]),
    ]);
    expect(pr).toMatchObject({
      day: "2026-01-11",
      kinds: ["weight", "e1rm"],
      weightKg: 105,
      heaviest: true,
      previousWeightKg: 100,
      daysWaited: 10,
    });
  });

  it("does not call a lighter set the heaviest when both records fall at once", () => {
    const [pr] = findPersonalRecords([
      workout("2026-01-01", [[80, 5]]),
      workout("2026-01-05", [
        [100, 1],
        [90, 8],
      ]),
    ]);
    expect(pr).toMatchObject({ weightKg: 90, reps: 8, heaviest: false });
  });

  it("ignores warm-ups, and long sets for estimated maxes", () => {
    expect(
      findPersonalRecords([
        workout("2026-01-01", [[100, 5]]),
        workout("2026-01-05", [
          [140, 1, "warmup"],
          [90, 20],
        ]),
      ]),
    ).toEqual([]);
  });

  it("counts reps for bodyweight lifts and never rewards more assistance", () => {
    const reps = findPersonalRecords([
      workout("2026-01-01", [[null, 8]], { lift: "Pull Up", load: "bodyweight" }),
      workout("2026-01-05", [[null, 10]], { lift: "Pull Up", load: "bodyweight" }),
    ]);
    expect(reps[0]).toMatchObject({ kinds: ["reps"], reps: 10, previousReps: 8 });

    const assisted = [
      workout("2026-01-01", [[20, 8]], { lift: "Assisted Dip", load: "assisted" }),
      workout("2026-01-05", [[40, 8]], { lift: "Assisted Dip", load: "assisted" }),
    ];
    expect(findPersonalRecords(assisted)).toEqual([]);
    expect(workoutVolumeKg(assisted[0]!)).toBe(0);
  });
});

describe("buildYearReview", () => {
  it("returns null for an empty account or a year with no workouts", () => {
    expect(buildYearReview([], 2026)).toBeNull();
    expect(buildYearReview([workout("2025-05-01", [[100, 5]])], 2026)).toBeNull();
  });

  it("judges this year's records against earlier years", () => {
    const review = buildYearReview(
      [
        workout("2025-12-01", [[120, 5]]),
        workout("2026-01-02", [[110, 5]]),
        workout("2026-02-02", [[115, 5]]),
      ],
      2026,
    )!;
    expect(review.totals.workouts).toBe(2);
    expect(review.prs).toEqual([]);
  });

  it("handles leap years and the last day of the year", () => {
    const review = buildYearReview([workout("2024-12-31", [[100, 5]])], 2024)!;
    expect(review.days).toHaveLength(366);
    expect(review.lastIndex).toBe(365);
    expect(review.days[365]).toMatchObject({ day: "2024-12-31", totalSets: 1 });
  });

  it("finds a break and what followed it", () => {
    const review = buildYearReview(
      [
        workout("2026-03-01", [[100, 5]]),
        workout("2026-03-21", [[95, 5]]),
        workout("2026-03-25", [[105, 5]]),
      ],
      2026,
    )!;
    expect(review.gap).toEqual({
      from: "2026-03-01",
      to: "2026-03-21",
      days: 19,
      workoutsAfter: 2,
      prsAfter: 1,
    });
  });

  it("agrees with itself across every total in the sample year", () => {
    const review = buildYearReview(createDemoHistory(), 2026)!;
    const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
    expect(sum(review.days.map((day) => day.totalSets))).toBe(review.totals.sets);
    expect(sum(review.days.map((day) => day.prCount))).toBe(review.prs.length);
    expect(sum(review.monthly.map((month) => month.workouts))).toBe(
      review.totals.workouts,
    );
    expect(sum(review.rhythm.flat())).toBe(review.totals.workouts);
    expect(review.drought).toMatchObject({ group: "legs" });
  });
});

describe("standingOn", () => {
  it("shows only what had happened by that day", () => {
    const review = buildYearReview(
      [
        workout("2026-01-01", [[100, 5]]),
        workout("2026-01-11", [[110, 5]]),
        workout("2026-01-21", [[90, 5]]),
      ],
      2026,
    )!;
    expect(standingOn(review, 5)).toMatchObject({ prsSoFar: 0, workoutsSoFar: 1 });
    const later = standingOn(review, 30);
    expect(later).toMatchObject({ prsSoFar: 1, workoutsSoFar: 3 });
    expect(later.bests[0]?.current?.weightKg).toBe(110);
  });
});

describe("scenesFor", () => {
  it("tells the whole story for a full year", () => {
    const review = buildYearReview(createDemoHistory("year"), 2026)!;
    expect(scenesFor(review)).toHaveLength(11);
  });

  it("drops scenes a short history cannot support", () => {
    const month = buildYearReview(createDemoHistory("new"), 2026)!;
    expect(scenesFor(month)).not.toContain("pattern");
    expect(scenesFor(month)).not.toContain("blocks");

    const single = buildYearReview([workout("2026-01-01", [[100, 5]])], 2026)!;
    expect(scenesFor(single)).toEqual([
      "title",
      "workouts",
      "split",
      "volume",
      "finale",
    ]);
  });
});

describe("sample athletes", () => {
  it("are the same on every visit", () => {
    expect(createDemoHistory()).toEqual(createDemoHistory());
    expect(createDemoHistory("empty")).toEqual([]);
    expect(availableYears(createDemoHistory())).toEqual([2026, 2025]);
  });
});

import { describe, expect, it } from "vitest";
import {
  bestSession,
  estimateOneRepMax,
  findPlateaus,
  trendAt,
  type LiftSession,
} from "./lifts";

const LIFT = { key: "bench", name: "Bench" };

/** One session a week with these estimates. */
function weekly(values: number[], first = 0): LiftSession[] {
  return values.map((e1rmKg, index) => ({
    day: first + index * 7,
    e1rmKg,
    weightKg: e1rmKg,
    reps: 1,
    sets: 4,
    avgReps: 5,
  }));
}

describe("estimated max", () => {
  it("uses Epley from 1 to 12 reps and refuses to guess beyond", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(100, 6)).toBeCloseTo(120);
    expect(estimateOneRepMax(60, 13)).toBeNull();
    expect(estimateOneRepMax(0, 5)).toBeNull();
  });

  it("ignores warmups and keeps the best working set", () => {
    const session = bestSession(3, [
      { type: "warmup", weightKg: 200, reps: 5 },
      { type: "normal", weightKg: 100, reps: 3 },
      { type: "normal", weightKg: 90, reps: 9 },
    ]);
    expect(session).toMatchObject({ weightKg: 90, reps: 9, sets: 2, avgReps: 6 });
  });

  it("follows the best of the last 28 days, then goes blank", () => {
    const sessions = weekly([110, 100, 101]);
    expect(trendAt(sessions, 27)).toBe(110);
    expect(trendAt(sessions, 28)).toBe(101);
    expect(trendAt(sessions, 60)).toBeNull();
    expect(trendAt(sessions, -1)).toBeNull();
  });
});

describe("plateaus", () => {
  it("runs from the unbeaten high to the session that beats it", () => {
    const sessions = weekly([95, 100, 99, 100, 99.5, 100, 100.4, 99, 100, 104]);
    expect(findPlateaus(LIFT, sessions, 63)).toMatchObject([
      { from: 7, to: 63, levelKg: 100, outcome: "broken", trend: "flat", sessions: 8 },
    ]);
  });

  it("stays quiet while a lift keeps climbing", () => {
    expect(
      findPlateaus(LIFT, weekly([100, 102, 104, 106, 108, 110, 112, 114]), 49),
    ).toEqual([]);
  });

  it("does not call a layoff or a comeback a plateau", () => {
    const before = weekly([100, 103, 106, 109]);
    const after = weekly([92, 95, 98, 101, 104, 107], 120);
    expect(findPlateaus(LIFT, [...before, ...after], 155)).toEqual([]);
  });

  it("marks one that is still open, and tells slipping from flat", () => {
    const flat = weekly([110, 109, 110, 109, 110, 109, 110, 109, 110]);
    expect(findPlateaus(LIFT, flat, 60)).toMatchObject([
      { outcome: "open", trend: "flat" },
    ]);
    const slipping = weekly([110, 109, 108, 107, 106, 105, 104, 103, 102]);
    expect(findPlateaus(LIFT, slipping, 200)).toMatchObject([
      { outcome: "ended", trend: "slipping" },
    ]);
  });
});
